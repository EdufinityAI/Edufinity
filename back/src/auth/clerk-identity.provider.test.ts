import { describe, expect, it, vi } from "vitest";
import type { AppConfig } from "../config.js";
import { ClerkIdentityProvider } from "./clerk-identity.provider.js";

const config: AppConfig = {
  DATABASE_URL: "https://example.com",
  CLERK_SECRET_KEY: "sk_test_dummy",
  CLERK_PUBLISHABLE_KEY: "pk_test_dummy",
  CLERK_JWT_KEY: "test-public-key",
  CLERK_AUTHORIZED_PARTIES: ["http://localhost:5173"],
  CLERK_CLOCK_SKEW_MS: 5000,
  CLERK_USER_SYNC_INTERVAL_MS: 300000,
  LLM_PROVIDER: "openai",
  LLM_MODEL: "test",
  GENIE_MAX_QUESTIONS: 4,
  PORT: 3000,
  DATABASE_ENABLE_WARMUP: "false",
  DATABASE_WARMUP_TIMEOUT_MS: 5000,
};

describe("ClerkIdentityProvider", () => {
  it("maps verified Clerk session claims without persisting the token", async () => {
    const authenticateRequest = vi.fn(async () => ({
      isAuthenticated: true,
      toAuth: () => ({
        userId: "user_123",
        sessionId: "sess_123",
        sessionClaims: { iat: 1_787_908_800, exp: 1_787_908_860 },
      }),
    }));
    const provider = new ClerkIdentityProvider(config, {
      authenticateRequest,
      users: { getUser: vi.fn() },
    } as never);

    const identity = await provider.authenticate({
      headers: { host: "localhost:3000", authorization: "Bearer token" },
      protocol: "http",
      raw: { url: "/v1/auth/me" },
      url: "/v1/auth/me",
      method: "GET",
    } as never);

    expect(identity).toEqual({
      userId: "user_123",
      sessionId: "sess_123",
      issuedAt: new Date(1_787_908_800_000),
      expiresAt: new Date(1_787_908_860_000),
    });
    expect(authenticateRequest).toHaveBeenCalledWith(expect.any(Request), expect.objectContaining({
      acceptsToken: "session_token",
      authorizedParties: ["http://localhost:5173"],
      clockSkewInMs: 5000,
    }));
  });

  it("treats an unauthenticated Clerk request state as unauthorized", async () => {
    const provider = new ClerkIdentityProvider(config, {
      authenticateRequest: vi.fn(async () => ({ isAuthenticated: false })),
      users: { getUser: vi.fn() },
    } as never);

    await expect(provider.authenticate({
      headers: { host: "localhost:3000" },
      protocol: "http",
      raw: { url: "/v1/auth/me" },
      url: "/v1/auth/me",
      method: "GET",
    } as never)).resolves.toBeNull();
  });
});
