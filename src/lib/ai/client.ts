import "server-only";
import Anthropic from "@anthropic-ai/sdk";

/**
 * MOTLY AI runs on Claude. Model is configurable; Claude Opus 5.5 by default.
 * Server-side refusal fallbacks are enabled ("default" routing) so a policy
 * decline on one model is retried on the server-chosen fallback model.
 */
export const AI_MODEL = process.env.MOTLY_AI_MODEL || "claude-opus-5-5";
export const FALLBACK_BETA = "server-side-fallback-2026-07-01";

export function aiEnabled() {
  return !!process.env.ANTHROPIC_API_KEY;
}

const g = globalThis as unknown as { __motlyAnthropic?: Anthropic };

export function anthropic(): Anthropic {
  if (!g.__motlyAnthropic) {
    g.__motlyAnthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
      // Explicit so a stray ANTHROPIC_BASE_URL in the host env can't redirect MOTLY's traffic.
      baseURL: process.env.MOTLY_ANTHROPIC_BASE_URL || "https://api.anthropic.com",
      maxRetries: 2,
      timeout: 10 * 60 * 1000,
    });
  }
  return g.__motlyAnthropic;
}

export class AiRefusalError extends Error {}

/** Pull the concatenated text out of a response's text blocks. */
export function textOf(content: Anthropic.Beta.BetaContentBlock[]): string {
  return content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");
}

/** Strict-JSON helper used with output_config.format. */
export function parseJson<T>(text: string): T {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start >= 0 && end > start) return JSON.parse(trimmed.slice(start, end + 1)) as T;
    throw new Error("MOTLY AI returned malformed JSON");
  }
}

/* ---- tiny JSON-schema builders (structured outputs need additionalProperties:false everywhere) ---- */
type Schema = Record<string, unknown>;
export const S = {
  str: (description?: string): Schema => ({ type: "string", ...(description ? { description } : {}) }),
  num: (description?: string): Schema => ({ type: "number", ...(description ? { description } : {}) }),
  int: (description?: string): Schema => ({ type: "integer", ...(description ? { description } : {}) }),
  bool: (description?: string): Schema => ({ type: "boolean", ...(description ? { description } : {}) }),
  enm: (values: readonly string[], description?: string): Schema => ({
    type: "string",
    enum: values,
    ...(description ? { description } : {}),
  }),
  arr: (items: Schema, description?: string): Schema => ({ type: "array", items, ...(description ? { description } : {}) }),
  obj: (properties: Record<string, Schema>, description?: string): Schema => ({
    type: "object",
    properties,
    required: Object.keys(properties),
    additionalProperties: false,
    ...(description ? { description } : {}),
  }),
  nullable: (schema: Schema): Schema => ({ anyOf: [schema, { type: "null" }] }),
};
