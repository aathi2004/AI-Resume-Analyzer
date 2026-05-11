// pdf-parse v2 exposes a `PDFParse` class backed by pdfjs-dist.
// We run this only in Node runtime (route handlers / server actions), never edge.

import { PDFParse } from "pdf-parse";
import { step, stepError, timer } from "@/lib/logger";

export interface ExtractedPdf {
  text: string;
  pageCount: number;
}

export async function extractPdfText(buffer: Buffer): Promise<ExtractedPdf> {
  const t = timer("pdf.extract");
  step("pdf.extract.input", { bytes: buffer.byteLength });
  const parser = new PDFParse({ data: new Uint8Array(buffer) });
  try {
    const text = await parser.getText();
    const result = {
      text: text.text.trim(),
      pageCount: text.pages.length,
    };
    t.end({ pageCount: result.pageCount, textChars: result.text.length });
    return result;
  } catch (err) {
    t.fail(err);
    throw err;
  } finally {
    await parser.destroy().catch((err: unknown) =>
      stepError("pdf.extract.destroy", err)
    );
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
