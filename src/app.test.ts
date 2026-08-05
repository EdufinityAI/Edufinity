import { describe, expect, it } from "vitest";
import { createApp } from "./app.js";
import type { AppConfig } from "./config.js";
import type { LlmClient } from "./llm.js";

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
});
