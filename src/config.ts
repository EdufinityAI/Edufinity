import "dotenv/config";
import { z } from "zod";

const configSchema = z.object({
  DATABASE_URL: z.url(),
  LLM_PROVIDER: z.enum(["openai", "anthropic", "google", "openai-compatible"]),
  LLM_MODEL: z.string().min(1),
  OPENAI_API_KEY: z.string().optional(),
  ANTHROPIC_API_KEY: z.string().optional(),
  GOOGLE_GENERATIVE_AI_API_KEY: z.string().optional(),
  LLM_API_KEY: z.string().optional(),
  LLM_BASE_URL: z.url().optional(),
  GENIE_MAX_QUESTIONS: z.coerce.number().int().min(1).max(10).default(4),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_ENABLE_WARMUP: z.enum(["true", "false"]).default("true"),
  DATABASE_WARMUP_TIMEOUT_MS: z.coerce.number().int().min(1000).default(5000),
});

export type AppConfig = z.infer<typeof configSchema>;

export function getConfig(env = process.env): AppConfig {
  return configSchema.parse(env);
}
