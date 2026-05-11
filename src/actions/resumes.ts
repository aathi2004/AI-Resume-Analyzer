"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";

export async function deleteResume(resumeId: string) {
  const user = await requireUser();
  await db.resume.deleteMany({ where: { id: resumeId, userId: user.id } });
  revalidatePath("/dashboard/resumes");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function renameResume(resumeId: string, title: string) {
  const user = await requireUser();
  const trimmed = title.trim().slice(0, 120);
  if (!trimmed) return { ok: false as const, error: "Title cannot be empty" };
  await db.resume.updateMany({
    where: { id: resumeId, userId: user.id },
    data: { title: trimmed },
  });
  revalidatePath(`/dashboard/resumes/${resumeId}`);
  revalidatePath("/dashboard/resumes");
  return { ok: true as const };
}
