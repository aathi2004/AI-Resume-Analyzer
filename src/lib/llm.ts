// LLM client.
//
// Backed by Groq via the OpenAI-compatible REST API — we point the official
// OpenAI Node SDK at Groq's base URL and pass the Groq API key. The rest of
// the codebase calls helpers in this module identically.
//
// Default model is llama-3.3-70b-versatile (fast, strong JSON-mode compliance,
// generous context window).

import OpenAI from "openai";

const GROQ_BASE_URL = "https://api.groq.com/openai/v1";

if (!process.env.GROQ_API_KEY) {
  console.warn("[llm] GROQ_API_KEY is not set — AI requests will fail.");
}

export const llm = new OpenAI({
  apiKey: process.env.GROQ_API_KEY ?? "missing",
  baseURL: GROQ_BASE_URL,
});

export const LLM_MODEL = process.env.GROQ_MODEL ?? "llama-3.3-70b-versatile";

// ---------------------------------------------------------------------------
// runJsonCompletion: robust wrapper for "give me a JSON object back" requests.
// ---------------------------------------------------------------------------

export interface LlmJsonOptions {
  systemPrompt: string;
  userPrompt: string;
  temperature?: number;
  /** Soft cap so a runaway response doesn't burn tokens. */
  maxTokens?: number;
}

export interface LlmJsonResult<T> {
  data: T;
  raw: string;
  usage?: { promptTokens?: number; completionTokens?: number; totalTokens?: number };
  jsonModeUsed: boolean;
}

/**
 * Run a chat completion and parse the JSON response.
 *
 * Compatibility strategy for Groq:
 *   1. Ensure the system prompt contains the literal word "json" (Groq's
 *      native JSON mode rejects requests that don't mention it).
 *   2. Try `response_format: { type: "json_object" }` first.
 *   3. If Groq returns 400 about response_format / json (some models don't
 *      support native JSON mode), retry WITHOUT response_format.
 *   4. Parse the model output tolerantly via `extractJson` — handles
 *      ```json fences, leading/trailing prose, and plain JSON.
 *
 * Throws on:
 *   - Network / auth failures (propagated)
 *   - Final JSON parse failure (with a 200-char snippet for debugging)
 */
export async function runJsonCompletion<T>(opts: LlmJsonOptions): Promise<LlmJsonResult<T>> {
  const systemPrompt = /\bjson\b/i.test(opts.systemPrompt)
    ? opts.systemPrompt
    : `${opts.systemPrompt}\n\nRespond with valid JSON only — no markdown fences, no prose, no commentary.`;

  const baseParams = {
    model: LLM_MODEL,
    temperature: opts.temperature ?? 0.4,
    max_tokens: opts.maxTokens,
    messages: [
      { role: "system" as const, content: systemPrompt },
      { role: "user" as const, content: opts.userPrompt },
    ],
  };

  let raw = "";
  let usage: LlmJsonResult<T>["usage"];
  let jsonModeUsed = true;

  try {
    const completion = await llm.chat.completions.create({
      ...baseParams,
      response_format: { type: "json_object" },
    });
    raw = completion.choices[0]?.message.content ?? "";
    usage = pickUsage(completion.usage);
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    const shouldRetryWithoutJsonMode =
      err instanceof OpenAI.APIError &&
      err.status === 400 &&
      /response_format|json[_ ]mode|must contain.*json/i.test(message);
    if (!shouldRetryWithoutJsonMode) throw err;

    jsonModeUsed = false;
    const completion = await llm.chat.completions.create(baseParams);
    raw = completion.choices[0]?.message.content ?? "";
    usage = pickUsage(completion.usage);
  }

  const data = extractJson<T>(raw);
  return { data, raw, usage, jsonModeUsed };
}

function pickUsage(usage?: OpenAI.CompletionUsage | null): LlmJsonResult<unknown>["usage"] {
  if (!usage) return undefined;
  return {
    promptTokens: usage.prompt_tokens,
    completionTokens: usage.completion_tokens,
    totalTokens: usage.total_tokens,
  };
}

/**
 * Tolerant JSON extractor for LLM output. Tries, in order:
 *   1. Strip ```json ... ``` fenced blocks and parse the contents.
 *   2. Brace-match from the first `{` to the last `}`.
 *   3. Plain parse of the trimmed input.
 *
 * Throws a descriptive error (including a 200-char preview of the raw text)
 * when none of those produces valid JSON.
 */
export function extractJson<T>(raw: string): T {
  if (!raw) throw new Error("LLM returned an empty response.");

  // 1. fenced block
  const fenceMatch = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch?.[1]) {
    try {
      return JSON.parse(fenceMatch[1].trim()) as T;
    } catch {
      /* fall through */
    }
  }

  // 2. brace-match
  const first = raw.indexOf("{");
  const last = raw.lastIndexOf("}");
  if (first !== -1 && last > first) {
    try {
      return JSON.parse(raw.slice(first, last + 1)) as T;
    } catch {
      /* fall through */
    }
  }

  // 3. plain parse
  try {
    return JSON.parse(raw.trim()) as T;
  } catch {
    /* give up */
  }

  const preview = raw.length > 200 ? `${raw.slice(0, 200)}…` : raw;
  throw new Error(`LLM response was not parseable JSON. First 200 chars: ${preview}`);
}
