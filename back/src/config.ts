import "dotenv/config";
import { z } from "zod";

const configSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.url().refine((value) => {
    const protocol = new URL(value).protocol;
    return protocol === "postgres:" || protocol === "postgresql:";
  }, "DATABASE_URL must use the postgres or postgresql protocol"),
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
  CLERK_ALLOW_JWT_TEMPLATES: z.enum(["true", "false"]).default("false"),
  LLM_PROVIDER: z.enum(["openai", "anthropic", "google", "openai-compatible"]),
  LLM_MODEL: z.string().min(1),
  OPENAI_API_KEY: z.string().optional(),
  ANTHROPIC_API_KEY: z.string().optional(),
  GOOGLE_GENERATIVE_AI_API_KEY: z.string().optional(),
  LLM_API_KEY: z.string().optional(),
  LLM_BASE_URL: z.url().optional(),
  LLM_REQUEST_TIMEOUT_MS: z.coerce.number().int().min(5_000).max(180_000).default(90_000),
  GENIE_MAX_QUESTIONS: z.coerce.number().int().min(1).max(10).default(4),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_ENABLE_WARMUP: z.enum(["true", "false"]).default("true"),
  DATABASE_WARMUP_TIMEOUT_MS: z.coerce.number().int().min(1000).default(5000),
  REQUEST_TIMEOUT_MS: z.coerce.number().int().min(10_000).max(300_000).default(130_000),
  API_RATE_LIMIT_MAX: z.coerce.number().int().min(10).max(10_000).default(120),
  API_RATE_LIMIT_WINDOW_MS: z.coerce.number().int().min(1_000).max(3_600_000).default(60_000),
  EXPENSIVE_RATE_LIMIT_MAX: z.coerce.number().int().min(1).max(1_000).default(12),
  TRUSTED_PROXIES: z.string().optional().transform((value) => value
    ?.split(",")
    .map((proxy) => proxy.trim())
    .filter(Boolean)),
}).superRefine((config, context) => {
  if (config.NODE_ENV !== "production") return;

  const databaseUrl = new URL(config.DATABASE_URL);
  if (!["require", "verify-full"].includes(databaseUrl.searchParams.get("sslmode") ?? "")) {
    context.addIssue({
      code: "custom",
      path: ["DATABASE_URL"],
      message: "Production DATABASE_URL must require verified TLS with sslmode=require or sslmode=verify-full",
    });
  }

  for (const [index, party] of config.CLERK_AUTHORIZED_PARTIES.entries()) {
    if (new URL(party).protocol !== "https:") {
      context.addIssue({
        code: "custom",
        path: ["CLERK_AUTHORIZED_PARTIES", index],
        message: "Production Clerk authorized parties must use HTTPS",
      });
    }
  }

  if (config.LLM_BASE_URL && new URL(config.LLM_BASE_URL).protocol !== "https:") {
    context.addIssue({
      code: "custom",
      path: ["LLM_BASE_URL"],
      message: "Production LLM_BASE_URL must use HTTPS",
    });
  }
});

type ParsedAppConfig = z.infer<typeof configSchema>;
type OptionalSecuritySettings =
  | "NODE_ENV"
  | "CLERK_ALLOW_JWT_TEMPLATES"
  | "REQUEST_TIMEOUT_MS"
  | "LLM_REQUEST_TIMEOUT_MS"
  | "API_RATE_LIMIT_MAX"
  | "API_RATE_LIMIT_WINDOW_MS"
  | "EXPENSIVE_RATE_LIMIT_MAX"
  | "TRUSTED_PROXIES";

// Security settings stay optional on the injectable test/config contract for
// backwards compatibility. getConfig() always supplies the validated defaults.
export type AppConfig = Omit<ParsedAppConfig, OptionalSecuritySettings>
  & Partial<Pick<ParsedAppConfig, OptionalSecuritySettings>>;

export function getConfig(env = process.env): AppConfig {
  return configSchema.parse(env);
}
