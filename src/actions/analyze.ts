"use server";

import { revalidatePath } from "next/cache";
import { AnalysisStatus, AnalysisType } from "@prisma/client";

import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { runJsonCompletion, LLM_MODEL } from "@/lib/llm";
import { ATS_SYSTEM_PROMPT, buildAtsUserPrompt } from "@/lib/prompts";
import { rateLimit } from "@/lib/ratelimit";
import { PLAN_LIMITS } from "@/lib/constants";
import { step, stepError, timer } from "@/lib/logger";
import { analyzeResumeSchema, type AnalyzeResumeInput } from "@/lib/validators";
import {
  computeWeightedAtsScore,
  type AtsAnalysisResult,
  type ScoreBreakdown,
} from "@/types/analysis";

export interface ActionResult<T = unknown> {
  ok: boolean;
  data?: T;
  error?: string;
  upgradeRequired?: boolean;
}

export async function analyzeResume(
  input: AnalyzeResumeInput
): Promise<ActionResult<{ analysisId: string }>> {
  const overall = timer("analyze.total");
  try {
    const parsed = analyzeResumeSchema.safeParse(input);
    if (!parsed.success) {
      overall.end({ stage: "bad-input" });
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
    }

    const user = await requireUser();

    const rl = rateLimit(`ai:${user.id}`, { limit: 10, windowMs: 60_000 });
    if (!rl.success) {
      overall.end({ stage: "rate-limited" });
      return { ok: false, error: "Too many requests. Try again in a moment." };
    }

    const limit = PLAN_LIMITS[user.plan].analysesPerMonth;
    if (user.monthlyUsage >= limit) {
      overall.end({ stage: "plan-limit", used: user.monthlyUsage, limit });
      return {
        ok: false,
        upgradeRequired: true,
        error: `You've used all ${limit} analyses on the ${user.plan.toLowerCase()} plan this month.`,
      };
    }

    const resume = await db.resume.findFirst({
      where: { id: parsed.data.resumeId, userId: user.id },
    });
    if (!resume) {
      overall.end({ stage: "resume-not-found" });
      return { ok: false, error: "Resume not found" };
    }
    if (!resume.extractedText || resume.extractedText.length < 50) {
      overall.end({ stage: "no-text", chars: resume.extractedText?.length ?? 0 });
      return { ok: false, error: "Resume text could not be extracted. Try re-uploading the PDF." };
    }
    step("analyze.resume.loaded", {
      resumeId: resume.id,
      chars: resume.extractedText.length,
      targetRole: parsed.data.targetRole ?? "General",
    });

    const analysis = await db.analysis.create({
      data: {
        userId: user.id,
        resumeId: resume.id,
        type: AnalysisType.ATS,
        status: AnalysisStatus.PROCESSING,
        targetRole: parsed.data.targetRole,
      },
    });

    try {
      const aiTimer = timer("analyze.llm");
      const { data: rawResult, raw, usage, jsonModeUsed } =
        await runJsonCompletion<AtsAnalysisResult>({
          systemPrompt: ATS_SYSTEM_PROMPT,
          userPrompt: buildAtsUserPrompt({
            resumeText: resume.extractedText,
            targetRole: parsed.data.targetRole,
          }),
          temperature: 0.3, // lower → more consistent scoring
        });
      aiTimer.end({
        model: LLM_MODEL,
        jsonModeUsed,
        bytes: raw.length,
        ...usage,
      });

      // Compute the overall ATS score deterministically server-side. The model
      // returns category scores only; the weighted sum is our math, not its.
      const computedAtsScore = computeWeightedAtsScore(
        rawResult.scoreBreakdown as ScoreBreakdown
      );
      const result: AtsAnalysisResult = {
        ...rawResult,
        atsScore: computedAtsScore,
        targetRole: parsed.data.targetRole ?? rawResult.targetRole ?? "General",
        schemaVersion: 2,
      };
      step("analyze.score.computed", {
        overall: computedAtsScore,
        structure: result.scoreBreakdown?.structureFormatting?.score,
        experience: result.scoreBreakdown?.experienceQuality?.score,
        projects: result.scoreBreakdown?.projectQuality?.score,
        skills: result.scoreBreakdown?.skillsRelevance?.score,
        keywords: result.scoreBreakdown?.keywordMatch?.score,
        impact: result.scoreBreakdown?.impactMetrics?.score,
        grammar: result.scoreBreakdown?.grammarClarity?.score,
      });

      await db.$transaction([
        db.analysis.update({
          where: { id: analysis.id },
          data: {
            status: AnalysisStatus.COMPLETED,
            atsScore: computedAtsScore,
            result: result as unknown as object,
          },
        }),
        db.user.update({
          where: { id: user.id },
          data: { monthlyUsage: { increment: 1 } },
        }),
      ]);

      revalidatePath(`/dashboard/resumes/${resume.id}`);
      revalidatePath("/dashboard");
      overall.end({ stage: "ok", analysisId: analysis.id, atsScore: computedAtsScore });
      return { ok: true, data: { analysisId: analysis.id } };
    } catch (err) {
      stepError("analyze.llm.fail", err, { analysisId: analysis.id });
      await db.analysis.update({
        where: { id: analysis.id },
        data: {
          status: AnalysisStatus.FAILED,
          error: err instanceof Error ? err.message : String(err),
        },
      });
      overall.end({ stage: "ai-failed" });
      return {
        ok: false,
        error: err instanceof Error ? err.message : "AI analysis failed. Please try again.",
      };
    }
  } catch (err) {
    stepError("analyze.unhandled", err);
    overall.end({ stage: "unhandled" });
    return { ok: false, error: err instanceof Error ? err.message : "Unexpected error" };
  }
}
