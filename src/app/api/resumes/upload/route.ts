// Server-side upload route. Bypasses UploadThing's onUploadComplete callback
// (which is unreliable on localhost without an external tunnel). Flow:
//   1. Client POSTs multipart/form-data with the PDF.
//   2. We authenticate + check plan limits.
//   3. UTApi.uploadFiles streams the file into UploadThing storage.
//   4. We download our own upload (UploadThing's URL is now public) and run
//      pdf-parse to extract text.
//   5. We insert a Resume row and return the id.
// Every step is logged via the structured step logger so we can see exactly
// where the request stalls if something goes wrong.

import { NextResponse } from "next/server";
import { UTApi } from "uploadthing/server";

import { db } from "@/lib/db";
import { getOrCreateUser } from "@/lib/auth";
import { extractPdfText } from "@/lib/pdf";
import { PLAN_LIMITS, MAX_RESUME_BYTES, ACCEPTED_RESUME_TYPES } from "@/lib/constants";
import { step, stepError, timer } from "@/lib/logger";

export const runtime = "nodejs";
export const maxDuration = 60; // seconds; allows for slow OpenAI/PDF work

const utapi = new UTApi();

export async function POST(req: Request) {
  const overall = timer("upload.total");
  try {
    // ---- 1. auth ----
    const user = await getOrCreateUser();
    if (!user) {
      overall.end({ stage: "unauthorized" });
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    step("upload.auth.ok", { userId: user.id });

    // ---- 2. parse form ----
    const formTimer = timer("upload.formdata");
    let form: FormData;
    try {
      form = await req.formData();
    } catch (err) {
      formTimer.fail(err);
      overall.end({ stage: "bad-form" });
      return NextResponse.json({ error: "Could not parse form data" }, { status: 400 });
    }
    const file = form.get("file");
    if (!(file instanceof File)) {
      formTimer.end({ has_file: false });
      overall.end({ stage: "missing-file" });
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }
    formTimer.end({ name: file.name, size: file.size, type: file.type });

    // ---- 3. validate ----
    if (!ACCEPTED_RESUME_TYPES.includes(file.type as (typeof ACCEPTED_RESUME_TYPES)[number])) {
      overall.end({ stage: "wrong-type" });
      return NextResponse.json({ error: "Only PDF uploads are supported" }, { status: 400 });
    }
    if (file.size > MAX_RESUME_BYTES) {
      overall.end({ stage: "too-large" });
      return NextResponse.json({ error: "File exceeds 8 MB limit" }, { status: 400 });
    }

    // ---- 4. plan limit ----
    const limit = PLAN_LIMITS[user.plan].resumeUploads;
    const count = await db.resume.count({ where: { userId: user.id } });
    if (count >= limit) {
      overall.end({ stage: "plan-limit", count, limit });
      return NextResponse.json(
        {
          error: `You've hit the ${user.plan.toLowerCase()} plan limit of ${limit} resumes. Upgrade to upload more.`,
          upgradeRequired: true,
        },
        { status: 403 }
      );
    }
    step("upload.plan.ok", { plan: user.plan, count, limit });

    // ---- 5. upload to UploadThing storage ----
    const uploadTimer = timer("upload.utapi");
    const utResult = await utapi.uploadFiles(file);
    if ("error" in utResult && utResult.error) {
      uploadTimer.fail(utResult.error);
      overall.end({ stage: "utapi-error" });
      return NextResponse.json(
        { error: utResult.error.message ?? "Upload to storage failed" },
        { status: 502 }
      );
    }
    if (!utResult.data) {
      uploadTimer.fail(new Error("UTApi returned no data"));
      overall.end({ stage: "utapi-no-data" });
      return NextResponse.json({ error: "Upload to storage failed" }, { status: 502 });
    }
    const uploaded = utResult.data;
    uploadTimer.end({ key: uploaded.key, url: uploaded.ufsUrl });

    // ---- 6. extract PDF text ----
    const extractTimer = timer("upload.extract");
    let extractedText = "";
    try {
      const buffer = Buffer.from(await file.arrayBuffer());
      const { text, pageCount } = await extractPdfText(buffer);
      extractedText = text;
      extractTimer.end({ pageCount, chars: text.length });
    } catch (err) {
      extractTimer.fail(err);
      extractedText = "";
    }

    // ---- 7. insert row ----
    const dbTimer = timer("upload.db.insert");
    const resume = await db.resume.create({
      data: {
        userId: user.id,
        title: file.name.replace(/\.pdf$/i, ""),
        fileName: file.name,
        fileUrl: uploaded.ufsUrl,
        fileKey: uploaded.key,
        fileSize: file.size,
        extractedText: extractedText || "(text extraction failed)",
      },
    });
    dbTimer.end({ resumeId: resume.id });

    overall.end({ stage: "ok", resumeId: resume.id });
    return NextResponse.json({ resumeId: resume.id });
  } catch (err) {
    stepError("upload.unhandled", err);
    overall.end({ stage: "unhandled-error" });
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed" },
      { status: 500 }
    );
  }
}
