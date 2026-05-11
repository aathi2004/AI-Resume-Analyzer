// pdf-parse v1.1.1 — pure-Node parser. We pinned this version because v2's
// pdfjs-dist dependency uses browser-only globals like `DOMMatrix` that
// blow up in Vercel's serverless runtime with
//   ReferenceError: DOMMatrix is not defined
//
// Only invoke from route handlers / server actions (Node runtime), never edge.

import pdf from "pdf-parse";
import { step, timer } from "@/lib/logger";

export interface ExtractedPdf {
  text: string;
  pageCount: number;
}

export async function extractPdfText(buffer: Buffer): Promise<ExtractedPdf> {
  const t = timer("pdf.extract");
  step("pdf.extract.input", { bytes: buffer.byteLength });
  try {
    const result = await pdf(buffer);
    const out = {
      text: (result.text ?? "").trim(),
      pageCount: result.numpages ?? 0,
    };
    t.end({ pageCount: out.pageCount, textChars: out.text.length });
    return out;
  } catch (err) {
    t.fail(err);
    throw err;
  }
}

export async function fetchAndExtractPdf(url: string): Promise<ExtractedPdf> {
  const t = timer("pdf.fetch");
  step("pdf.fetch.url", { url });
  let res: Response;
  try {
    res = await fetch(url, { cache: "no-store" });
  } catch (err) {
    t.fail(err);
    throw err;
  }
  if (!res.ok) {
    const err = new Error(`Failed to download PDF (${res.status})`);
    t.fail(err);
    throw err;
  }
  const arrayBuffer = await res.arrayBuffer();
  t.end({ status: res.status, bytes: arrayBuffer.byteLength });
  return extractPdfText(Buffer.from(arrayBuffer));
}
