"use server";

import { revalidatePath } from "next/cache";
import { AnalysisStatus, AnalysisType } from "@prisma/client";

import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { runJsonCompletion } from "@/lib/llm";
import { COVER_LETTER_SYSTEM_PROMPT, buildCoverLetterUserPrompt } from "@/lib/prompts";
import { rateLimit } from "@/lib/ratelimit";
import { PLAN_LIMITS } from "@/lib/constants";
import { stepError } from "@/lib/logger";
import { coverLetterSchema, type CoverLetterInput } from "@/lib/validators";
import type { CoverLetterResult } from "@/types/analysis";
import type { ActionResult } from "@/actions/analyze";

export async function generateCoverLetter(
  input: CoverLetterInput
): Promise<ActionResult<{ analysisId: string; coverLetter: string }>> {
  try {
    const parsed = coverLetterSchema.safeParse(input);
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
        type: AnalysisType.COVER_LETTER,
        status: AnalysisStatus.PROCESSING,
      },
    });

    try {
      const { data: result } = await runJsonCompletion<CoverLetterResult>({
        systemPrompt: COVER_LETTER_SYSTEM_PROMPT,
        userPrompt: buildCoverLetterUserPrompt({
          resumeText: resume.extractedText,
          company: parsed.data.company,
          role: parsed.data.role,
          jobDescription: parsed.data.jobDescription,
          tone: parsed.data.tone,
        }),
        temperature: 0.7,
      });

      await db.$transaction([
        db.analysis.update({
          where: { id: analysis.id },
          data: {
            status: AnalysisStatus.COMPLETED,
            generatedText: result.coverLetter,
            result: result as unknown as object,
          },
        }),
        db.user.update({
          where: { id: user.id },
          data: { monthlyUsage: { increment: 1 } },
        }),
      ]);

      revalidatePath("/dashboard/cover-letter");
      return { ok: true, data: { analysisId: analysis.id, coverLetter: result.coverLetter } };
    } catch (err) {
      stepError("cover-letter.llm.fail", err, { analysisId: analysis.id });
      await db.analysis.update({
        where: { id: analysis.id },
        data: {
          status: AnalysisStatus.FAILED,
          error: err instanceof Error ? err.message : String(err),
        },
      });
      return {
        ok: false,
        error: err instanceof Error ? err.message : "Cover letter generation failed.",
      };
    }
  } catch (err) {
    stepError("cover-letter.unhandled", err);
    return { ok: false, error: err instanceof Error ? err.message : "Unexpected error" };
  }
}
