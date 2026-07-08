import OpenAI from "openai";
import { env } from "../config/env";
import { BatchExtractionResult, RawCsvRow } from "../types";
import { buildBatchPrompt, buildSystemPrompt } from "./prompt.service";
import { sleep } from "../utils/batch";
import { logger } from "../utils/logger";

/**
 * Groq exposes an OpenAI-compatible /chat/completions endpoint, so the
 * standard `openai` SDK works unmodified - just point it at Groq's base URL.
 * This keeps the codebase provider-agnostic: swapping to any other
 * OpenAI-compatible host (Gemini's OpenAI-compat endpoint, OpenRouter,
 * a self-hosted vLLM server, etc.) only means changing env.ai values.
 */
const client = env.ai.apiKey
  ? new OpenAI({
      apiKey: env.ai.apiKey,
      baseURL: env.ai.baseUrl,
    })
  : null;

/** Strips accidental markdown fences before JSON.parse. */
function cleanJsonResponse(raw: string): string {
  return raw
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
}

function validateShape(data: unknown): data is BatchExtractionResult {
  if (!data || typeof data !== "object") return false;
  const candidate = data as Record<string, unknown>;
  return Array.isArray(candidate.parsed) && Array.isArray(candidate.skipped);
}

/**
 * Sends a single batch of raw CSV rows to the AI model and returns the
 * parsed CRM records. Retries on transient failures (network errors,
 * malformed JSON, rate limits) up to `env.processing.maxRetries` times
 * with exponential backoff.
 */
export async function extractBatchWithAI(
  rows: RawCsvRow[],
  batchIndex: number
): Promise<BatchExtractionResult> {
  if (!client) {
    logger.warn("GROQ_API_KEY is not configured; skipping batch extraction", {
      batchIndex,
    });
    return {
      parsed: [],
      skipped: rows,
    };
  }

  let lastError: unknown;

  for (let attempt = 1; attempt <= env.processing.maxRetries; attempt += 1) {
    try {
      const response = await client.chat.completions.create({
        model: env.ai.model,
        temperature: 0.1,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: buildSystemPrompt() },
          { role: "user", content: buildBatchPrompt(rows) },
        ],
      });

      const text = response.choices[0]?.message?.content ?? "";
      const cleaned = cleanJsonResponse(text);
      const parsed = JSON.parse(cleaned);

      if (!validateShape(parsed)) {
        throw new Error("AI response did not match the expected schema");
      }

      return parsed;
    } catch (error) {
      lastError = error;
      logger.warn(
        `Batch ${batchIndex} attempt ${attempt}/${env.processing.maxRetries} failed`,
        { error: error instanceof Error ? error.message : error }
      );

      if (attempt < env.processing.maxRetries) {
        await sleep(500 * 2 ** (attempt - 1)); // exponential backoff
      }
    }
  }

  logger.error(`Batch ${batchIndex} failed after all retries`, { lastError });

  // Fail closed: treat the whole batch as skipped rather than losing data silently.
  return {
    parsed: [],
    skipped: rows,
  };
}
