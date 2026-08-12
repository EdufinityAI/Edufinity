import "dotenv/config";
import { z } from "zod";

const configSchema = z.object({
  DATABASE_URL: z.string().url(),
  LLM_PROVIDER: z.enum(["openai", "anthropic", "google", "openai-compatible"]),
  LLM_MODEL: z.string().min(1),
  OPENAI_API_KEY: z.string().optional(),
  ANTHROPIC_API_KEY: z.string().optional(),
  GOOGLE_GENERATIVE_AI_API_KEY: z.string().optional(),
  LLM_API_KEY: z.string().optional(),
  LLM_BASE_URL: z.string().url().optional(),
  GENIE_MAX_QUESTIONS: z.coerce.number().int().min(1).max(10).default(4),
  PORT: z.coerce.number().int().positive().default(3000),
});

export type AppConfig = z.infer<typeof configSchema>;

export function getConfig(env = process.env): AppConfig {
  return configSchema.parse(env);
}
