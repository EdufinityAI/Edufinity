import { describe, expect, it, vi } from "vitest";
import { createApp } from "./app.js";
import type { AppConfig } from "./config.js";
import { LlmRateLimitError, OUT_OF_SCOPE_RESPONSE, type LlmClient } from "./llm/index.js";
import { LEARNING_MODE_QUESTION } from "./genie/learning-mode.js";
import { createTestAuth } from "./test/test-auth.js";

describe("API boundaries", () => {
  const config: AppConfig = { DATABASE_URL: "https://example.com", CLERK_SECRET_KEY: "sk_test_dummy", CLERK_PUBLISHABLE_KEY: "pk_test_dummy", CLERK_AUTHORIZED_PARTIES: ["http://localhost:5173"], CLERK_CLOCK_SKEW_MS: 5000, CLERK_USER_SYNC_INTERVAL_MS: 300000, LLM_PROVIDER: "openai", LLM_MODEL: "test", GENIE_MAX_QUESTIONS: 4, PORT: 3000, DATABASE_ENABLE_WARMUP: "false", DATABASE_WARMUP_TIMEOUT_MS: 5000 };
  const llm: LlmClient = { respond: async () => ({ message: "What would you like to build?", options: [] }) };
  const repo = {
    createDiscussion: async () => ({}),
    addMessage: async () => ({}),
    getDiscussion: async () => null,
    listDiscussions: async () => [],
    healthCheck: async () => ({ status: "ok", responseTimeMs: 5 }),
  } as any;
  const courseRepo = {} as any;

  it("rejects a protected request without an authenticated Clerk session", async () => {
    const auth = createTestAuth();
    auth.identityProvider.authenticate = async () => null;
    const app = createApp(config, repo, llm, courseRepo, undefined, auth);
    const response = await app.inject({ method: "POST", url: "/v1/discussions/start_discussion", payload: { message: "Learn Python" } });
    expect(response.statusCode).toBe(401);
    expect(response.json()).toMatchObject({ error: "unauthorized" });
    await app.close();
  });

  it("reports database readiness", async () => {
    const app = createApp(config, repo, llm, courseRepo, undefined, createTestAuth());

    const response = await app.inject({ method: "GET", url: "/health" });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      status: "ok",
      database: "ok",
      responseTimeMs: expect.any(Number),
    });
    await app.close();
  });

  it("reports an unavailable database without exposing its error", async () => {
    const unavailableRepo = {
      ...repo,
      healthCheck: async () => ({
        status: "error",
        responseTimeMs: 100,
        message: "Connection refused",
      }),
    };
    const app = createApp(config, unavailableRepo, llm, courseRepo, undefined, createTestAuth());

    const response = await app.inject({ method: "GET", url: "/health" });

    expect(response.statusCode).toBe(503);
    expect(response.json()).toMatchObject({
      status: "error",
      database: "error",
    });
    await app.close();
  });

  it("does not reveal discussion existence across user ids", async () => {
    const app = createApp(config, repo, llm, courseRepo, undefined, createTestAuth());
    const response = await app.inject({ method: "POST", url: "/v1/discussions/6ba7b810-9dad-11d1-80b4-00c04fd430c8/reply", payload: { user_id: "another-user", message: "Hello" } });
    expect(response.statusCode).toBe(404);
    await app.close();
  });

  it("keeps an explicit weather request outside the learning discussion scope", async () => {
    let llmCalled = false;
    const scopedRepo = {
      createDiscussion: async () => ({ id: "6ba7b810-9dad-11d1-80b4-00c04fd430c8", userId: "learner", title: null, learningGoal: null, createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" }),
      addMessage: async (_discussionId: string, message: { role: "user" | "assistant"; content: string; options?: unknown[] }) => ({ id: `${message.role}-message`, role: message.role, content: message.content, options: message.options ?? [], createdAt: "2026-01-01T00:00:00.000Z" }),
      getDiscussion: async () => null,
      listDiscussions: async () => [],
    } as any;
    const scopedLlm: LlmClient = { respond: async () => { llmCalled = true; return { message: "should not be used", options: [] }; } };
    const app = createApp(config, scopedRepo, scopedLlm, courseRepo, undefined, createTestAuth());

    const response = await app.inject({ method: "POST", url: "/v1/discussions/start_discussion", payload: { message: "What's the weather like?" } });

    expect(response.statusCode).toBe(201);
    expect(response.json().ai_response).toMatchObject({ message: OUT_OF_SCOPE_RESPONSE, options: [] });
    expect(llmCalled).toBe(false);
    await app.close();
  });

  it("asks for a learning mode when the initial request has enough context", async () => {
    const readyRepo = {
      createDiscussion: async () => ({
        id: "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
        userId: "learner",
        title: "Automate reports with Python",
        learningGoal: "Automate reports with Python",
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      }),
      addMessage: async (_discussionId: string, message: { role: "user" | "assistant"; content: string; options?: unknown[] }) => ({
        id: `${message.role}-message`,
        role: message.role,
        content: message.content,
        options: message.options ?? [],
        selectedOptionId: null,
        createdAt: "2026-01-01T00:00:00.000Z",
      }),
      getDiscussion: async () => null,
      listDiscussions: async () => [],
    } as any;
    const readyLlm: LlmClient = {
      respond: async () => ({
        message: "I have enough detail to create your course.",
        options: [],
        ready_to_create_course: true,
      }),
    };
    const courseCreator = {
      createCourseFromDiscussion: vi.fn(async () => ({
        course: { id: "initial-course", title: "Python Report Automation" },
        file: { name: "python-report-automation.html", mime_type: "text/html", url: "/initial-course-file" },
      })),
    };
    const app = createApp(config, readyRepo, readyLlm, courseRepo, courseCreator as never, createTestAuth());

    const response = await app.inject({
      method: "POST",
      url: "/v1/discussions/start_discussion",
      payload: {
        message: "I am a beginner and want to automate weekly reports with Python",
      },
    });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toMatchObject({
      ai_response: {
        message: LEARNING_MODE_QUESTION,
        options: [{ id: "quick" }, { id: "drill" }, { id: "deep" }],
      },
    });
    expect(courseCreator.createCourseFromDiscussion).not.toHaveBeenCalled();
    await app.close();
  });

  it("returns a useful 429 response when the AI provider quota is exhausted", async () => {
    const scopedRepo = {
      createDiscussion: async () => ({ id: "6ba7b810-9dad-11d1-80b4-00c04fd430c8", userId: "learner", title: null, learningGoal: null, createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" }),
      addMessage: async (_discussionId: string, message: { role: "user" | "assistant"; content: string; options?: unknown[] }) => ({ id: `${message.role}-message`, role: message.role, content: message.content, options: message.options ?? [], createdAt: "2026-01-01T00:00:00.000Z" }),
      getDiscussion: async () => null,
      listDiscussions: async () => [],
    } as any;
    const rateLimitedLlm: LlmClient = {
      respond: async () => { throw new LlmRateLimitError(new Error("quota exhausted")); },
    };
    const app = createApp(config, scopedRepo, rateLimitedLlm, courseRepo, undefined, createTestAuth());

    const response = await app.inject({
      method: "POST",
      url: "/v1/discussions/start_discussion",
      payload: { message: "I want to learn Python" },
    });

    expect(response.statusCode).toBe(429);
    expect(response.json()).toEqual({
      error: "llm_rate_limited",
      message: "The AI provider quota is exhausted. Retry later or configure another provider.",
    });
    await app.close();
  });
});
