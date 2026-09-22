import Fastify from "fastify";
import { describe, expect, it, vi } from "vitest";
import type { AppConfig } from "../config.js";
import type { AppUser, IdentityProfile } from "./auth.types.js";
import { registerAuthentication, type AuthDependencies } from "./auth.plugin.js";

const config: AppConfig = {
  DATABASE_URL: "https://example.com",
  CLERK_SECRET_KEY: "sk_test_dummy",
  CLERK_PUBLISHABLE_KEY: "pk_test_dummy",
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

const profile: IdentityProfile = {
  clerkUserId: "user_clerk_123",
  primaryEmail: "learner@example.com",
  firstName: "Ada",
  lastName: "Lovelace",
  username: "ada",
  imageUrl: "https://img.clerk.com/ada.png",
  banned: false,
  locked: false,
  clerkCreatedAt: new Date("2026-01-01T00:00:00.000Z"),
  clerkUpdatedAt: new Date("2026-08-01T00:00:00.000Z"),
  lastSignInAt: new Date("2026-08-28T09:00:00.000Z"),
};

describe("Clerk authentication plugin", () => {
  it("rejects missing, invalid, or expired Clerk user tokens", async () => {
    const auth = createDependencies();
    auth.identityProvider.authenticate = vi.fn(async () => null);
    const app = createProbeApp(auth);

    const response = await app.inject({ method: "GET", url: "/v1/probe" });

    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({
      error: "unauthorized",
      message: "A valid, unexpired Clerk user token is required.",
    });
    expect(auth.identityProvider.getUser).not.toHaveBeenCalled();
    await app.close();
  });

  it("creates the application user from Clerk and distinguishes session identity from token timing", async () => {
    const auth = createDependencies();
    const app = createProbeApp(auth);

    const response = await app.inject({ method: "GET", url: "/v1/auth/me" });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      user: {
        clerk_user_id: "user_clerk_123",
        primary_email: "learner@example.com",
        first_name: "Ada",
      },
      session: {
        id: "sess_123",
      },
      token: {
        issued_at: "2026-08-28T09:00:00.000Z",
        expires_at: "2026-08-28T09:01:00.000Z",
        expires_in_seconds: 60,
      },
    });
    expect(auth.identityProvider.getUser).toHaveBeenCalledWith("user_clerk_123");
    expect(auth.users.upsert).toHaveBeenCalledWith(profile);
    await app.close();
  });

  it("returns a null session ID for a valid JWT template token", async () => {
    const auth = createDependencies();
    auth.identityProvider.authenticate = vi.fn(async () => ({
      userId: "user_clerk_123",
      sessionId: null,
      issuedAt: new Date("2026-08-28T09:00:00.000Z"),
      expiresAt: new Date("2026-08-28T10:00:00.000Z"),
    }));
    const app = createProbeApp(auth);

    const response = await app.inject({ method: "GET", url: "/v1/auth/me" });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      user: { clerk_user_id: "user_clerk_123" },
      session: { id: null },
      token: { expires_in_seconds: 3600 },
    });
    await app.close();
  });

  it("overwrites caller-supplied user IDs with the verified Clerk subject", async () => {
    const auth = createDependencies();
    const app = createProbeApp(auth);

    const response = await app.inject({
      method: "POST",
      url: "/v1/probe?user_id=attacker",
      payload: { user_id: "attacker" },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      auth_user_id: "user_clerk_123",
      body_user_id: "user_clerk_123",
      query_user_id: "user_clerk_123",
    });
    await app.close();
  });

  it("does not turn malformed non-object bodies into valid request objects", async () => {
    const auth = createDependencies();
    const app = createProbeApp(auth);

    const response = await app.inject({
      method: "POST",
      url: "/v1/probe",
      payload: [],
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      auth_user_id: "user_clerk_123",
      body_is_array: true,
      query_user_id: "user_clerk_123",
    });
    await app.close();
  });

  it("reuses a fresh persisted user without calling the Clerk Backend API", async () => {
    const auth = createDependencies(createAppUser({
      lastSyncedAt: new Date("2026-08-28T08:59:00.000Z"),
    }));
    const app = createProbeApp(auth);

    const response = await app.inject({ method: "GET", url: "/v1/auth/me" });

    expect(response.statusCode).toBe(200);
    expect(auth.identityProvider.getUser).not.toHaveBeenCalled();
    expect(auth.users.upsert).not.toHaveBeenCalled();
    await app.close();
  });

  it("refreshes a stale persisted user from Clerk", async () => {
    const auth = createDependencies(createAppUser({
      lastSyncedAt: new Date("2026-08-28T08:54:59.000Z"),
    }));
    const app = createProbeApp(auth);

    const response = await app.inject({ method: "GET", url: "/v1/auth/me" });

    expect(response.statusCode).toBe(200);
    expect(auth.identityProvider.getUser).toHaveBeenCalledWith("user_clerk_123");
    expect(auth.users.upsert).toHaveBeenCalledWith(profile);
    await app.close();
  });

  it("returns a service error when a new user cannot be persisted", async () => {
    const auth = createDependencies();
    auth.users.upsert = vi.fn(async () => { throw new Error("database unavailable"); });
    const app = createProbeApp(auth);

    const response = await app.inject({ method: "GET", url: "/v1/auth/me" });

    expect(response.statusCode).toBe(503);
    expect(response.json()).toMatchObject({ error: "identity_sync_failed" });
    await app.close();
  });

  it("blocks a user that Clerk reports as banned or locked", async () => {
    const auth = createDependencies();
    auth.identityProvider.getUser = vi.fn(async () => ({ ...profile, banned: true }));
    const app = createProbeApp(auth);

    const response = await app.inject({ method: "GET", url: "/v1/probe" });

    expect(response.statusCode).toBe(403);
    expect(response.json()).toMatchObject({ error: "account_disabled" });
    await app.close();
  });
});

function createDependencies(initialUser: AppUser | null = null): AuthDependencies {
  let storedUser = initialUser;
  return {
    now: () => new Date("2026-08-28T09:00:00.000Z"),
    identityProvider: {
      authenticate: vi.fn(async () => ({
        userId: "user_clerk_123",
        sessionId: "sess_123",
        issuedAt: new Date("2026-08-28T09:00:00.000Z"),
        expiresAt: new Date("2026-08-28T09:01:00.000Z"),
      })),
      getUser: vi.fn(async () => profile),
    },
    users: {
      findByClerkUserId: vi.fn(async () => storedUser),
      upsert: vi.fn(async (input) => {
        const synchronizedUser: AppUser = {
          id: "71ad9d61-9521-44a4-9dd6-bf599ea41583",
          ...input,
          lastSyncedAt: new Date("2026-08-28T09:00:00.000Z"),
          createdAt: new Date("2026-08-28T09:00:00.000Z"),
          updatedAt: new Date("2026-08-28T09:00:00.000Z"),
        };
        storedUser = synchronizedUser;
        return synchronizedUser;
      }),
    },
  };
}

function createProbeApp(auth: AuthDependencies) {
  const app = Fastify();
  registerAuthentication(app, config, auth);
  app.all("/v1/probe", async (request) => ({
    auth_user_id: request.auth?.session.userId,
    body_user_id: isRecord(request.body) ? request.body.user_id : undefined,
    body_is_array: Array.isArray(request.body),
    query_user_id: (request.query as Record<string, unknown>).user_id,
  }));
  return app;
}

function createAppUser(overrides: Partial<AppUser> = {}): AppUser {
  return {
    id: "71ad9d61-9521-44a4-9dd6-bf599ea41583",
    ...profile,
    lastSyncedAt: new Date("2026-08-28T09:00:00.000Z"),
    createdAt: new Date("2026-08-28T09:00:00.000Z"),
    updatedAt: new Date("2026-08-28T09:00:00.000Z"),
    ...overrides,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
