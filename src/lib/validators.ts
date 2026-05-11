import { z } from "zod";
import { TARGET_ROLES } from "@/lib/constants";

export const analyzeResumeSchema = z.object({
  resumeId: z.string().min(1),
  targetRole: z.enum(TARGET_ROLES).optional(),
});

export const jdMatchSchema = z.object({
  resumeId: z.string().min(1),
  jobDescription: z.string().min(40, "Paste at least a few sentences from the job description"),
  targetRole: z.string().max(120).optional(),
});

export const coverLetterSchema = z.object({
  resumeId: z.string().min(1),
  company: z.string().min(1).max(120),
  role: z.string().min(1).max(120),
  jobDescription: z.string().min(40),
  tone: z.enum(["professional", "warm", "confident", "concise"]).default("professional"),
});

export const compareSchema = z.object({
  baseResumeId: z.string().min(1),
  newResumeId: z.string().min(1),
});

export const checkoutSchema = z.object({
  priceId: z.string().min(1),
});

export type AnalyzeResumeInput = z.infer<typeof analyzeResumeSchema>;
export type JdMatchInput = z.infer<typeof jdMatchSchema>;
export type CoverLetterInput = z.infer<typeof coverLetterSchema>;
export type CompareInput = z.infer<typeof compareSchema>;
