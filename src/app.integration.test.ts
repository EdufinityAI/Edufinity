import { randomUUID } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "./app.js";
import type { AppConfig } from "./config.js";
import type { LlmClient } from "./llm.js";
import { DiscussionRepository } from "./repository.js";

const databaseUrl = process.env.INTEGRATION_DATABASE_URL;

if (!databaseUrl) {
  describe.skip("discussion API with Neon", () => {});
} else {
describe("discussion API with Neon", () => {
  const userId = `api-e2e-${randomUUID()}`;
  const config: AppConfig = {
    DATABASE_URL: databaseUrl!,
    LLM_PROVIDER: "openai",
    LLM_MODEL: "test-model",
    PORT: 3000,
  };
  const llm: LlmClient = {
    respond: async (history) => ({
      message: `Reply to: ${history.at(-1)?.content}`,
      options: [{ id: "continue", label: "Continue", value: "Continue learning" }],
    }),
  };
  const repository = new DiscussionRepository(databaseUrl!);
  const app = createApp(config, repository, llm);

  beforeAll(async () => app.ready());
  afterAll(async () => {
    await neon(databaseUrl!)`DELETE FROM discussions WHERE user_id = ${userId}`;
    await app.close();
  });

  it("serves health, starts a discussion, replies, and lists only the user's discussion", async () => {
    const health = await app.inject({ method: "GET", url: "/health" });
    expect(health.statusCode).toBe(200);
    expect(health.json()).toEqual({ status: "ok" });

    const started = await app.inject({
      method: "POST",
      url: "/v1/discussions/start_discussion",
      payload: { user_id: userId, message: "I want to learn TypeScript" },
    });
    expect(started.statusCode).toBe(201);
    const startBody = started.json();
    expect(startBody.discussion.userId).toBe(userId);
    expect(startBody.ai_response.message).toContain("I want to learn TypeScript");

    const replied = await app.inject({
      method: "POST",
      url: `/v1/discussions/${startBody.discussion.id}/reply`,
      payload: { user_id: userId, message: "Start with the basics" },
    });
    expect(replied.statusCode).toBe(200);
    expect(replied.json().ai_response.message).toContain("Start with the basics");

    const listed = await app.inject({ method: "GET", url: `/v1/discussions?user_id=${userId}` });
    expect(listed.statusCode).toBe(200);
    expect(listed.json().discussions).toHaveLength(1);
    expect(listed.json().discussions[0].id).toBe(startBody.discussion.id);
  });
});
}
