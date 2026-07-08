import dotenv from "dotenv";

dotenv.config();

/**
 * Centralized, typed access to environment configuration.
 * No hardcoded values should appear elsewhere in the codebase.
 */
export const env = {
  port: Number(process.env.PORT ?? 8080),
  nodeEnv: process.env.NODE_ENV ?? "development",
  frontendOrigin: process.env.FRONTEND_ORIGIN ?? "http://localhost:3000",

  ai: {
    apiKey: process.env.GROQ_API_KEY?.trim() ?? "",
    model: process.env.GROQ_MODEL?.trim() ?? "llama-3.3-70b-versatile",
    baseUrl: process.env.AI_BASE_URL?.trim() ?? "https://api.groq.com/openai/v1",
  },

  processing: {
    batchSize: Number(process.env.BATCH_SIZE ?? 25),
    maxRetries: Number(process.env.MAX_RETRIES ?? 3),
  },

  rateLimit: {
    windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS ?? 60_000),
    maxRequests: Number(process.env.RATE_LIMIT_MAX_REQUESTS ?? 20),
  },
};

export function assertRequiredEnv(): void {
  if (!env.ai.apiKey) {
    // eslint-disable-next-line no-console
    console.warn(
      "[env] GROQ_API_KEY is not set. AI extraction calls will fail until it is configured."
    );
  }
}
