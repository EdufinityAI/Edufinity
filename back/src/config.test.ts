import { describe, expect, it } from "vitest";
import { getConfig } from "./config.js";

const baseEnv = {
  DATABASE_URL: "postgresql://user:password@example.com/database?sslmode=require",
  CLERK_SECRET_KEY: "sk_test_dummy",
  CLERK_PUBLISHABLE_KEY: "pk_test_dummy",
  CLERK_AUTHORIZED_PARTIES: "http://localhost:5173,https://app.edufinity.example",
  LLM_PROVIDER: "openai",
  LLM_MODEL: "test-model",
};

describe("authentication configuration", () => {
  it("normalizes the exact authorized frontend origins", () => {
    const config = getConfig(baseEnv);

    expect(config.CLERK_AUTHORIZED_PARTIES).toEqual([
      "http://localhost:5173",
      "https://app.edufinity.example",
    ]);
    expect(config.CLERK_CLOCK_SKEW_MS).toBe(5000);
    expect(config.CLERK_USER_SYNC_INTERVAL_MS).toBe(300000);
  });

  it("rejects authorized parties that include a path", () => {
    expect(() => getConfig({
      ...baseEnv,
      CLERK_AUTHORIZED_PARTIES: "https://app.edufinity.example/sign-in",
    })).toThrow(/invalid origin/i);
  });
});
