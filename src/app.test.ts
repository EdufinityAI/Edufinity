import { describe, expect, it, vi } from "vitest";
import { createApp } from "./app.js";
import type { AppConfig } from "./config.js";
import { LlmRateLimitError } from "./llm.error.js";
import { OUT_OF_SCOPE_RESPONSE, type LlmClient } from "./llm.js";

describe("API boundaries", () => {
  const config: AppConfig = { DATABASE_URL: "https://example.com", LLM_PROVIDER: "openai", LLM_MODEL: "test", GENIE_MAX_QUESTIONS: 4, PORT: 3000 };
  const llm: LlmClient = { respond: async () => ({ message: "What would you like to build?", options: [] }) };
  const repo = {
    createDiscussion: async () => ({}),
    addMessage: async () => ({}),
    getDiscussion: async () => null,
    listDiscussions: async () => [],
    healthCheck: async () => {},
  } as any;
  const courseRepo = {} as any;

  it("rejects a discussion without an identifying user", async () => {
    const app = createApp(config, repo, llm, courseRepo);
    const response = await app.inject({ method: "POST", url: "/v1/discussions/start_discussion", payload: { message: "Learn Python" } });
    expect(response.statusCode).toBe(400);
    await app.close();
  });

  it("reports database readiness", async () => {
    const app = createApp(config, repo, llm, courseRepo);

    const response = await app.inject({ method: "GET", url: "/health" });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: "ok", database: "ok" });
    await app.close();
  });

  it("reports an unavailable database without exposing its error", async () => {
    const unavailableRepo = {
      ...repo,
      healthCheck: async () => { throw new Error("database unavailable"); },
    };
    const app = createApp(config, unavailableRepo, llm, courseRepo);

    const response = await app.inject({ method: "GET", url: "/health" });

    expect(response.statusCode).toBe(503);
    expect(response.json()).toEqual({ status: "error", database: "unavailable" });
    await app.close();
  });

  it("does not reveal discussion existence across user ids", async () => {
    const app = createApp(config, repo, llm, courseRepo);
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
    const app = createApp(config, scopedRepo, scopedLlm, courseRepo);

    const response = await app.inject({ method: "POST", url: "/v1/discussions/start_discussion", payload: { user_id: "learner", message: "What's the weather like?" } });

    expect(response.statusCode).toBe(201);
    expect(response.json().ai_response).toMatchObject({ message: OUT_OF_SCOPE_RESPONSE, options: [] });
    expect(llmCalled).toBe(false);
    await app.close();
  });

  it("creates a course immediately when the initial request has enough context", async () => {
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
    const app = createApp(config, readyRepo, readyLlm, courseRepo, courseCreator as never);

    const response = await app.inject({
      method: "POST",
      url: "/v1/discussions/start_discussion",
      payload: {
        user_id: "learner",
        message: "I am a beginner and want to automate weekly reports with Python",
      },
    });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toMatchObject({
      ai_response: { message: "Your interactive course is ready.", options: [] },
      course: { id: "initial-course" },
      file: { url: "/initial-course-file" },
    });
    expect(courseCreator.createCourseFromDiscussion).toHaveBeenCalledWith("learner", [{
      role: "user",
      content: "I am a beginner and want to automate weekly reports with Python",
    }]);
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
    const app = createApp(config, scopedRepo, rateLimitedLlm, courseRepo);

    const response = await app.inject({
      method: "POST",
      url: "/v1/discussions/start_discussion",
      payload: { user_id: "learner", message: "I want to learn Python" },
    });

    expect(response.statusCode).toBe(429);
    expect(response.json()).toEqual({
      error: "llm_rate_limited",
      message: "The AI provider quota is exhausted. Retry later or configure another provider.",
    });
    await app.close();
  });
});
