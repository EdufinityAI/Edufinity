import "dotenv/config";
import { z } from "zod";

const configSchema = z.object({
  DATABASE_URL: z.url(),
  CLERK_SECRET_KEY: z.string().startsWith("sk_"),
  CLERK_PUBLISHABLE_KEY: z.string().startsWith("pk_"),
  CLERK_JWT_KEY: z.string().min(1).optional(),
  CLERK_AUTHORIZED_PARTIES: z.string().min(1).transform((value, context) => {
    const parties = value.split(",").map((party) => party.trim()).filter(Boolean);
    const invalidParty = parties.find((party) => {
      try {
        const url = new URL(party);
        return url.origin !== party;
      } catch {
        return true;
      }
    });
    if (invalidParty) {
      context.addIssue({
        code: "custom",
        message: `CLERK_AUTHORIZED_PARTIES contains an invalid origin: ${invalidParty}`,
      });
      return z.NEVER;
    }
    return parties;
  }),
  CLERK_CLOCK_SKEW_MS: z.coerce.number().int().min(0).max(60_000).default(5_000),
  CLERK_USER_SYNC_INTERVAL_MS: z.coerce.number().int().min(0).default(300_000),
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
