"use server";

import { revalidatePath } from "next/cache";
import { AnalysisStatus, AnalysisType } from "@prisma/client";

import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { runJsonCompletion } from "@/lib/llm";
import { COMPARE_SYSTEM_PROMPT, buildCompareUserPrompt } from "@/lib/prompts";
import { rateLimit } from "@/lib/ratelimit";
import { PLAN_LIMITS } from "@/lib/constants";
import { stepError } from "@/lib/logger";
import { compareSchema, type CompareInput } from "@/lib/validators";
import type { CompareResult } from "@/types/analysis";
import type { ActionResult } from "@/actions/analyze";

export async function compareResumes(
  input: CompareInput
): Promise<ActionResult<{ analysisId: string; result: CompareResult }>> {
  try {
    const parsed = compareSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };

    const user = await requireUser();

    const rl = rateLimit(`ai:${user.id}`, { limit: 10, windowMs: 60_000 });
    if (!rl.success) return { ok: false, error: "Too many requests. Try again in a moment." };

    const limit = PLAN_LIMITS[user.plan].analysesPerMonth;
    if (user.monthlyUsage >= limit) {
      return { ok: false, upgradeRequired: true, error: "Monthly limit reached." };
    }

    const [base, current] = await Promise.all([
      db.resume.findFirst({ where: { id: parsed.data.baseResumeId, userId: user.id } }),
      db.resume.findFirst({ where: { id: parsed.data.newResumeId, userId: user.id } }),
    ]);
    if (!base || !current) return { ok: false, error: "One or both resumes not found" };

    const analysis = await db.analysis.create({
      data: {
        userId: user.id,
        resumeId: current.id,
        comparedToId: base.id,
        type: AnalysisType.COMPARE,
        status: AnalysisStatus.PROCESSING,
      },
    });

    try {
      const { data: result } = await runJsonCompletion<CompareResult>({
        systemPrompt: COMPARE_SYSTEM_PROMPT,
        userPrompt: buildCompareUserPrompt({
          baseText: base.extractedText,
          newText: current.extractedText,
        }),
        temperature: 0.3,
      });

      await db.$transaction([
        db.analysis.update({
          where: { id: analysis.id },
          data: {
            status: AnalysisStatus.COMPLETED,
            result: result as unknown as object,
          },
        }),
        db.user.update({
          where: { id: user.id },
          data: { monthlyUsage: { increment: 1 } },
        }),
      ]);

      revalidatePath("/dashboard/compare");
      return { ok: true, data: { analysisId: analysis.id, result } };
    } catch (err) {
      stepError("compare.llm.fail", err, { analysisId: analysis.id });
      await db.analysis.update({
        where: { id: analysis.id },
        data: {
          status: AnalysisStatus.FAILED,
          error: err instanceof Error ? err.message : String(err),
        },
      });
      return {
        ok: false,
        error: err instanceof Error ? err.message : "Resume comparison failed.",
      };
    }
  } catch (err) {
    stepError("compare.unhandled", err);
    return { ok: false, error: err instanceof Error ? err.message : "Unexpected error" };
  }
}
