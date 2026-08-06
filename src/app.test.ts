import { describe, expect, it } from "vitest";
import { createApp } from "./app.js";
import type { AppConfig } from "./config.js";
import { OUT_OF_SCOPE_RESPONSE, type LlmClient } from "./llm.js";

describe("API boundaries", () => {
  const config: AppConfig = { DATABASE_URL: "https://example.com", LLM_PROVIDER: "openai", LLM_MODEL: "test", PORT: 3000 };
  const llm: LlmClient = { respond: async () => ({ message: "What would you like to build?", options: [] }) };
  const repo = { createDiscussion: async () => ({}), addMessage: async () => ({}), getDiscussion: async () => null, listDiscussions: async () => [] } as any;

  it("rejects a discussion without an identifying user", async () => {
    const app = createApp(config, repo, llm);
    const response = await app.inject({ method: "POST", url: "/v1/discussions/start_discussion", payload: { message: "Learn Python" } });
    expect(response.statusCode).toBe(400);
    await app.close();
  });

  it("does not reveal discussion existence across user ids", async () => {
    const app = createApp(config, repo, llm);
    const response = await app.inject({ method: "POST", url: "/v1/discussions/6ba7b810-9dad-11d1-80b4-00c04fd430c8/reply", payload: { user_id: "another-user", message: "Hello" } });
    expect(response.statusCode).toBe(404);
    await app.close();
  });

  it("keeps an explicit weather request outside the learning discussion scope", async () => {
    let llmCalled = false;
    const scopedRepo = {
      createDiscussion: async () => ({ id: "6ba7b810-9dad-11d1-80b4-00c04fd430c8", userId: "learner", title: null, learningGoal: null, createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" }),
      addMessage: async (_discussionId: string, role: "user" | "assistant", content: string, options: unknown[] = []) => ({ id: `${role}-message`, role, content, options, createdAt: "2026-01-01T00:00:00.000Z" }),
      getDiscussion: async () => null,
      listDiscussions: async () => [],
    } as any;
    const scopedLlm: LlmClient = { respond: async () => { llmCalled = true; return { message: "should not be used", options: [] }; } };
    const app = createApp(config, scopedRepo, scopedLlm);

    const response = await app.inject({ method: "POST", url: "/v1/discussions/start_discussion", payload: { user_id: "learner", message: "What's the weather like?" } });

    expect(response.statusCode).toBe(201);
    expect(response.json().ai_response).toMatchObject({ message: OUT_OF_SCOPE_RESPONSE, options: [] });
    expect(llmCalled).toBe(false);
    await app.close();
  });
});
