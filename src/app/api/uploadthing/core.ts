import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UploadThingError } from "uploadthing/server";
import { auth } from "@clerk/nextjs/server";

import { db } from "@/lib/db";
import { fetchAndExtractPdf } from "@/lib/pdf";
import { getOrCreateUser } from "@/lib/auth";
import { PLAN_LIMITS } from "@/lib/constants";

const f = createUploadthing();

export const ourFileRouter = {
  resumeUploader: f({
    pdf: {
      // Must be a literal UploadThing accepts. Mirrors MAX_RESUME_BYTES (8 MB).
      maxFileSize: "8MB",
      maxFileCount: 1,
    },
  })
    .middleware(async () => {
      const { userId: clerkId } = await auth();
      if (!clerkId) throw new UploadThingError("Unauthorized");

      const user = await getOrCreateUser();
      if (!user) throw new UploadThingError("User not found");

      const limit = PLAN_LIMITS[user.plan].resumeUploads;
      const count = await db.resume.count({ where: { userId: user.id } });
      if (count >= limit) {
        throw new UploadThingError(
          `You've hit the ${user.plan.toLowerCase()} plan limit of ${limit} resumes. Upgrade to upload more.`
        );
      }
      return { userId: user.id };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      // Extract text from the uploaded PDF and persist the Resume row.
      let extractedText = "";
      try {
        const { text } = await fetchAndExtractPdf(file.ufsUrl);
        extractedText = text;
      } catch (err) {
        console.error("[uploadthing] PDF extraction failed", err);
      }

      const resume = await db.resume.create({
        data: {
          userId: metadata.userId,
          title: file.name.replace(/\.pdf$/i, ""),
          fileName: file.name,
          fileUrl: file.ufsUrl,
          fileKey: file.key,
          fileSize: file.size,
          extractedText: extractedText || "(text extraction failed)",
        },
      });

      return { resumeId: resume.id };
    }),
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;
