"use server";

import { revalidatePath } from "next/cache";
import { AnalysisStatus, AnalysisType } from "@prisma/client";

import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { runJsonCompletion } from "@/lib/llm";
import { JD_MATCH_SYSTEM_PROMPT, buildJdMatchUserPrompt } from "@/lib/prompts";
import { rateLimit } from "@/lib/ratelimit";
import { PLAN_LIMITS } from "@/lib/constants";
import { stepError } from "@/lib/logger";
import { jdMatchSchema, type JdMatchInput } from "@/lib/validators";
import type { JdMatchResult } from "@/types/analysis";
import type { ActionResult } from "@/actions/analyze";

export async function matchJobDescription(
  input: JdMatchInput
): Promise<ActionResult<{ analysisId: string; matchScore: number; result: JdMatchResult }>> {
  try {
    const parsed = jdMatchSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };

    const user = await requireUser();

    const rl = rateLimit(`ai:${user.id}`, { limit: 10, windowMs: 60_000 });
    if (!rl.success) return { ok: false, error: "Too many requests. Try again in a moment." };

    const limit = PLAN_LIMITS[user.plan].analysesPerMonth;
    if (user.monthlyUsage >= limit) {
      return { ok: false, upgradeRequired: true, error: "Monthly limit reached." };
    }

    const resume = await db.resume.findFirst({
      where: { id: parsed.data.resumeId, userId: user.id },
    });
    if (!resume) return { ok: false, error: "Resume not found" };

    const analysis = await db.analysis.create({
      data: {
        userId: user.id,
        resumeId: resume.id,
        type: AnalysisType.JD_MATCH,
        status: AnalysisStatus.PROCESSING,
        targetRole: parsed.data.targetRole,
        jobDescription: parsed.data.jobDescription,
      },
    });

    try {
      const { data: result } = await runJsonCompletion<JdMatchResult>({
        systemPrompt: JD_MATCH_SYSTEM_PROMPT,
        userPrompt: buildJdMatchUserPrompt({
          resumeText: resume.extractedText,
          jobDescription: parsed.data.jobDescription,
          targetRole: parsed.data.targetRole,
        }),
        temperature: 0.3,
      });
      const matchScore = Math.max(0, Math.min(100, Math.round(result.matchScore ?? 0)));

      await db.$transaction([
        db.analysis.update({
          where: { id: analysis.id },
          data: {
            status: AnalysisStatus.COMPLETED,
            matchScore,
            result: result as unknown as object,
          },
        }),
        db.user.update({
          where: { id: user.id },
          data: { monthlyUsage: { increment: 1 } },
        }),
      ]);

      revalidatePath("/dashboard/job-match");
      return {
        ok: true,
        data: { analysisId: analysis.id, matchScore, result: { ...result, matchScore } },
      };
    } catch (err) {
      stepError("job-match.llm.fail", err, { analysisId: analysis.id });
      await db.analysis.update({
        where: { id: analysis.id },
        data: {
          status: AnalysisStatus.FAILED,
          error: err instanceof Error ? err.message : String(err),
        },
      });
      return {
        ok: false,
        error: err instanceof Error ? err.message : "JD match analysis failed.",
      };
    }
  } catch (err) {
    stepError("job-match.unhandled", err);
    return { ok: false, error: err instanceof Error ? err.message : "Unexpected error" };
  }
}
