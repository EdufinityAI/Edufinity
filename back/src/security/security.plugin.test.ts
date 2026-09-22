import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import type { AppConfig } from "../config.js";
import { registerSecurity } from "./security.plugin.js";

const config: AppConfig = {
  DATABASE_URL: "https://example.com",
  CLERK_SECRET_KEY: "sk_test_dummy",
  CLERK_PUBLISHABLE_KEY: "pk_test_dummy",
  CLERK_AUTHORIZED_PARTIES: ["https://app.edufinity.example"],
  CLERK_CLOCK_SKEW_MS: 5_000,
  CLERK_USER_SYNC_INTERVAL_MS: 300_000,
  LLM_PROVIDER: "openai",
  LLM_MODEL: "test",
  GENIE_MAX_QUESTIONS: 4,
  PORT: 3_000,
  DATABASE_ENABLE_WARMUP: "false",
  DATABASE_WARMUP_TIMEOUT_MS: 5_000,
  API_RATE_LIMIT_MAX: 2,
  API_RATE_LIMIT_WINDOW_MS: 60_000,
};

describe("HTTP security controls", () => {
  it("sets browser defenses and only grants CORS to an allow-listed origin", async () => {
    const app = createProbeApp();

    const allowed = await app.inject({
      method: "GET",
      url: "/v1/probe",
      headers: { origin: "https://app.edufinity.example" },
    });
    const denied = await app.inject({
      method: "GET",
      url: "/health",
      headers: { origin: "https://attacker.example" },
    });

    expect(allowed.headers["access-control-allow-origin"]).toBe("https://app.edufinity.example");
    expect(denied.headers["access-control-allow-origin"]).toBeUndefined();
    expect(allowed.headers["content-security-policy"]).toContain("default-src 'none'");
    expect(allowed.headers["x-content-type-options"]).toBe("nosniff");
    expect(allowed.headers["referrer-policy"]).toBe("no-referrer");
    expect(allowed.headers["permissions-policy"]).toContain("camera=()");
    expect(allowed.headers["cache-control"]).toBe("no-store");
    await app.close();
  });

  it("rate-limits authenticated API callers without limiting health probes", async () => {
    const app = createProbeApp();

    expect((await app.inject({ method: "GET", url: "/v1/probe" })).statusCode).toBe(200);
    expect((await app.inject({ method: "GET", url: "/v1/probe" })).statusCode).toBe(200);
    const limited = await app.inject({ method: "GET", url: "/v1/probe" });

    expect(limited.statusCode).toBe(429);
    expect(limited.json()).toMatchObject({ error: "rate_limited" });
    expect((await app.inject({ method: "GET", url: "/health" })).statusCode).toBe(200);
    await app.close();
  });
});

function createProbeApp() {
  const app = Fastify();
  app.decorateRequest("auth", null);
  app.addHook("preHandler", async (request) => {
    request.auth = {
      session: {
        userId: "user_123",
        sessionId: "session_123",
        issuedAt: new Date(),
        expiresAt: new Date(Date.now() + 60_000),
      },
      user: {} as never,
    };
  });
  registerSecurity(app, config);
  app.after((error) => {
    if (error) throw error;
    app.get("/v1/probe", async () => ({ ok: true }));
    app.get("/health", async () => ({ ok: true }));
  });
  return app;
}
