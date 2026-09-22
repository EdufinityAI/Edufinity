import Fastify from "fastify";
import { describe, expect, it, vi } from "vitest";
import { registerAuthentication } from "../../auth/auth.plugin.js";
import type { AppConfig } from "../../config.js";
import { createTestAuth } from "../../test/test-auth.js";
import type { Discussion } from "../genie.repository.js";
import { registerListDiscussionsController } from "./list-discussions.controller.js";
import type { DiscussionControllerDependencies } from "./types.js";

const config: AppConfig = {
  DATABASE_URL: "https://example.com",
  CLERK_SECRET_KEY: "sk_test_dummy",
  CLERK_PUBLISHABLE_KEY: "pk_test_dummy",
  CLERK_AUTHORIZED_PARTIES: ["http://localhost:5173"],
  CLERK_CLOCK_SKEW_MS: 5_000,
  CLERK_USER_SYNC_INTERVAL_MS: 300_000,
  LLM_PROVIDER: "openai",
  LLM_MODEL: "test",
  GENIE_MAX_QUESTIONS: 4,
  PORT: 3_000,
  DATABASE_ENABLE_WARMUP: "false",
  DATABASE_WARMUP_TIMEOUT_MS: 5_000,
};

const discussion: Discussion = {
  id: "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
  userId: "clerk-user",
  title: "Learn TypeScript",
  learningGoal: "Learn TypeScript",
  createdAt: "2026-08-30T09:00:00.000Z",
  updatedAt: "2026-08-31T09:00:00.000Z",
};

describe("GET /v1/discussions", () => {
  it("rejects requests without a valid Clerk session", async () => {
    const auth = createTestAuth("clerk-user");
    auth.identityProvider.authenticate = vi.fn(async () => null);
    const listDiscussions = vi.fn(async () => []);
    const app = createListApp(auth, listDiscussions);

    const response = await app.inject({ method: "GET", url: "/v1/discussions" });

    expect(response.statusCode).toBe(401);
    expect(response.json()).toMatchObject({ error: "unauthorized" });
    expect(listDiscussions).not.toHaveBeenCalled();
    await app.close();
  });

  it("uses only the authenticated Clerk user ID when listing discussions", async () => {
    const auth = createTestAuth("clerk-user");
    const listDiscussions = vi.fn(async () => [discussion]);
    const app = createListApp(auth, listDiscussions);

    const response = await app.inject({
      method: "GET",
      url: "/v1/discussions?user_id=another-user&limit=10&cursor=2026-09-01T09%3A00%3A00.000Z",
    });

    expect(response.statusCode).toBe(200);
    expect(listDiscussions).toHaveBeenCalledWith(
      "clerk-user",
      10,
      "2026-09-01T09:00:00.000Z",
    );
    expect(response.json()).toEqual({ discussions: [discussion], next_cursor: null });
    await app.close();
  });
});

function createListApp(
  auth: ReturnType<typeof createTestAuth>,
  listDiscussions: (userId: string, limit: number, cursor?: string) => Promise<Discussion[]>,
) {
  const app = Fastify();
  registerAuthentication(app, config, auth);
  registerListDiscussionsController(app, {
    repository: { listDiscussions },
  } as unknown as DiscussionControllerDependencies);
  return app;
}
