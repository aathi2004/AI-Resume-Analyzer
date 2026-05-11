// Tiny structured step logger for the upload + analysis pipeline.
// Prints to stdout with a timestamp, a stage name, and key/value pairs.
// Use `step("stage", { k: v })` for one-shot events and `timer("stage")`
// for measuring how long an async chunk takes.

const isProd = process.env.NODE_ENV === "production";

function fmt(stage: string, payload?: Record<string, unknown>) {
  const ts = new Date().toISOString();
  const body = payload ? ` ${JSON.stringify(payload)}` : "";
  return `[${ts}] ${stage}${body}`;
}

export function step(stage: string, payload?: Record<string, unknown>) {
  console.log(fmt(stage, payload));
}

export function stepError(stage: string, err: unknown, payload?: Record<string, unknown>) {
  const message = err instanceof Error ? err.message : String(err);
  const stack = isProd ? undefined : err instanceof Error ? err.stack : undefined;
  console.error(fmt(`${stage} ERROR`, { ...payload, message, stack }));
}

export function timer(stage: string) {
  const start = Date.now();
  step(`${stage}.start`);
  return {
    end(payload?: Record<string, unknown>) {
      step(`${stage}.end`, { ms: Date.now() - start, ...payload });
    },
    fail(err: unknown, payload?: Record<string, unknown>) {
      stepError(`${stage}.fail`, err, { ms: Date.now() - start, ...payload });
    },
  };
}
