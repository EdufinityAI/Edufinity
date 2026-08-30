import { describe, expect, it, vi } from "vitest";
import { createApp } from "../../app.js";
import type { AppConfig } from "../../config.js";
import type { AiResponse, LlmClient } from "../../llm/index.js";
import { LEARNING_MODE_QUESTION, learningModeOptions } from "../learning-mode.js";
import { createTestAuth } from "../../test/test-auth.js";

const discussionId = "6ba7b810-9dad-11d1-80b4-00c04fd430c8";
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
const assistantOptions: AiResponse["options"] = [
  { id: "data", label: "Data analysis", value: "Learn Python for data analysis" },
];
const courseRepository = {} as never;

function makeRepository() {
  return {
    getDiscussion: vi.fn(async () => ({ id: discussionId })),
    getHistory: vi.fn(async () => [
      {
        id: "assistant-message",
        role: "assistant" as const,
        content: "What will you use Python for?",
        options: assistantOptions,
        selectedOptionId: null,
        createdAt: "2026-01-01T00:00:00.000Z",
      },
    ]),
    addMessage: vi.fn(async (
      _discussionId: string,
      message: {
        role: "user" | "assistant";
        content: string;
        options?: AiResponse["options"];
        selectedOptionId?: string;
      },
    ) => ({
      id: `${message.role}-message`,
      role: message.role,
      content: message.content,
      options: message.options ?? [],
      selectedOptionId: message.selectedOptionId ?? null,
      createdAt: "2026-01-01T00:00:00.000Z",
    })),
    createDiscussion: vi.fn(),
    listDiscussions: vi.fn(),
  };
}

describe("reply option selection", () => {
  it("resolves an option ID to its value and stores the selected ID", async () => {
    const repository = makeRepository();
    const respond = vi.fn(async () => ({ message: "Great choice", options: [] }));
    const app = createApp(config, repository as never, { respond }, courseRepository, undefined, createTestAuth());

    const response = await app.inject({
      method: "POST",
      url: `/v1/discussions/${discussionId}/reply`,
      payload: { user_id: "learner", option_id: "data" },
    });

    expect(response.statusCode).toBe(200);
    expect(respond).toHaveBeenCalledWith([
      { role: "assistant", content: "What will you use Python for?" },
      { role: "user", content: "Learn Python for data analysis" },
    ]);
    expect(repository.addMessage.mock.calls[0]).toEqual([
      discussionId,
      {
        role: "user",
        content: "Learn Python for data analysis",
        selectedOptionId: "data",
      },
    ]);
    await app.close();
  });

  it("asks for the learning mode when the learner selects create_course", async () => {
    const repository = makeRepository();
    repository.getHistory.mockResolvedValue([{
      id: "assistant-message",
      role: "assistant",
      content: "I have enough context. Would you like the course now?",
      options: [{
        id: "create_course",
        label: "Create interactive course",
        value: "Create my interactive course now",
      }],
      selectedOptionId: null,
      createdAt: "2026-01-01T00:00:00.000Z",
    }]);
    const respond = vi.fn<LlmClient["respond"]>();
    const courseCreator = {
      createCourseFromDiscussion: vi.fn(async () => ({
        course: { id: "course-id", title: "Python Course" },
        file: { name: "python-course.html", mime_type: "text/html", url: "/course-file" },
      })),
    };
    const app = createApp(
      config,
      repository as never,
      { respond },
      {} as never,
      courseCreator as never,
      createTestAuth(),
    );

    const response = await app.inject({
      method: "POST",
      url: `/v1/discussions/${discussionId}/reply`,
      payload: { user_id: "learner", option_id: "create_course" },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      ai_response: {
        message: LEARNING_MODE_QUESTION,
        options: [
          { id: "quick", label: "Quick" },
          { id: "drill", label: "Drill" },
          { id: "deep", label: "Deep" },
        ],
      },
    });
    expect(courseCreator.createCourseFromDiscussion).not.toHaveBeenCalled();
    expect(respond).not.toHaveBeenCalled();
    expect(repository.addMessage.mock.calls[0][1]).toMatchObject({
      role: "user",
      selectedOptionId: "create_course",
    });
    await app.close();
  });

  it("uses the final allowed question for the learning mode", async () => {
    const repository = makeRepository();
    repository.getHistory.mockResolvedValue(Array.from({ length: 3 }, (_, index) => ({
      id: `assistant-${index + 1}`,
      role: "assistant",
      content: `Question ${index + 1}?`,
      options: [],
      selectedOptionId: null,
      createdAt: `2026-01-01T00:00:0${index}.000Z`,
    })));
    const respond = vi.fn<LlmClient["respond"]>();
    const courseCreator = {
      createCourseFromDiscussion: vi.fn(async () => ({
        course: { id: "automatic-course", title: "Automatic Python Course" },
        file: { name: "automatic-python-course.html", mime_type: "text/html", url: "/automatic-course-file" },
      })),
    };
    const app = createApp(
      config,
      repository as never,
      { respond },
      courseRepository,
      courseCreator as never,
      createTestAuth(),
    );

    const response = await app.inject({
      method: "POST",
      url: `/v1/discussions/${discussionId}/reply`,
      payload: { user_id: "learner", message: "I can study thirty minutes every day" },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      ai_response: {
        message: LEARNING_MODE_QUESTION,
        options: [{ id: "quick" }, { id: "drill" }, { id: "deep" }],
      },
    });
    expect(courseCreator.createCourseFromDiscussion).not.toHaveBeenCalled();
    expect(respond).not.toHaveBeenCalled();
    await app.close();
  });

  it("asks for the learning mode when Genie has enough context", async () => {
    const repository = makeRepository();
    const respond = vi.fn(async () => ({
      message: "I have enough detail to create your course.",
      options: [],
      ready_to_create_course: true,
    }));
    const courseCreator = {
      createCourseFromDiscussion: vi.fn(async () => ({
        course: { id: "ready-course", title: "Python Report Automation" },
        file: { name: "python-report-automation.html", mime_type: "text/html", url: "/ready-course-file" },
      })),
    };
    const app = createApp(
      config,
      repository as never,
      { respond },
      courseRepository,
      courseCreator as never,
      createTestAuth(),
    );

    const response = await app.inject({
      method: "POST",
      url: `/v1/discussions/${discussionId}/reply`,
      payload: {
        user_id: "learner",
        message: "I am a beginner and want to automate weekly reports with Python",
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      ai_response: {
        message: LEARNING_MODE_QUESTION,
        options: [{ id: "quick" }, { id: "drill" }, { id: "deep" }],
      },
    });
    expect(courseCreator.createCourseFromDiscussion).not.toHaveBeenCalled();
    await app.close();
  });

  it("creates the course after the learner selects a learning mode", async () => {
    const repository = makeRepository();
    repository.getHistory.mockResolvedValue([{
      id: "learning-mode-message",
      role: "assistant",
      content: LEARNING_MODE_QUESTION,
      options: [...learningModeOptions],
      selectedOptionId: null,
      createdAt: "2026-01-01T00:00:00.000Z",
    }]);
    const respond = vi.fn<LlmClient["respond"]>();
    const courseCreator = {
      createCourseFromDiscussion: vi.fn(async () => ({
        course: { id: "quick-course", title: "Quick Python Course" },
        file: { name: "quick-python-course.html", mime_type: "text/html", url: "/quick-course-file" },
      })),
    };
    const app = createApp(
      config,
      repository as never,
      { respond },
      courseRepository,
      courseCreator as never,
      createTestAuth(),
    );

    const response = await app.inject({
      method: "POST",
      url: `/v1/discussions/${discussionId}/reply`,
      payload: { user_id: "learner", option_id: "quick" },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      ai_response: { message: "Your interactive course is ready." },
      course: { id: "quick-course" },
      file: { url: "/quick-course-file" },
    });
    expect(courseCreator.createCourseFromDiscussion).toHaveBeenCalledWith("learner", [
      { role: "assistant", content: LEARNING_MODE_QUESTION },
      { role: "user", content: learningModeOptions[0].value },
    ]);
    expect(respond).not.toHaveBeenCalled();
    await app.close();
  });

  it("keeps the learning-mode prompt as the final question until a mode is selected", async () => {
    const repository = makeRepository();
    repository.getHistory.mockResolvedValue([{
      id: "learning-mode-message",
      role: "assistant",
      content: LEARNING_MODE_QUESTION,
      options: [...learningModeOptions],
      selectedOptionId: null,
      createdAt: "2026-01-01T00:00:00.000Z",
    }]);
    const respond = vi.fn<LlmClient["respond"]>();
    const courseCreator = {
      createCourseFromDiscussion: vi.fn(),
    };
    const app = createApp(
      config,
      repository as never,
      { respond },
      courseRepository,
      courseCreator as never,
      createTestAuth(),
    );

    const response = await app.inject({
      method: "POST",
      url: `/v1/discussions/${discussionId}/reply`,
      payload: { user_id: "learner", message: "I am not sure yet" },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      ai_response: {
        message: LEARNING_MODE_QUESTION,
        options: [{ id: "quick" }, { id: "drill" }, { id: "deep" }],
      },
    });
    expect(respond).not.toHaveBeenCalled();
    expect(courseCreator.createCourseFromDiscussion).not.toHaveBeenCalled();
    await app.close();
  });

  it("rejects an option ID that is not on the latest assistant message", async () => {
    const repository = makeRepository();
    repository.getHistory.mockResolvedValue([
      {
        id: "old-assistant-message",
        role: "assistant",
        content: "Pick an old option",
        options: [{ id: "old", label: "Old", value: "Old value" }],
        selectedOptionId: null,
        createdAt: "2026-01-01T00:00:00.000Z",
      },
      {
        id: "latest-assistant-message",
        role: "assistant",
        content: "Pick the current option",
        options: assistantOptions,
        selectedOptionId: null,
        createdAt: "2026-01-01T00:00:01.000Z",
      },
    ]);
    const respond = vi.fn<LlmClient["respond"]>();
    const app = createApp(config, repository as never, { respond }, courseRepository, undefined, createTestAuth());

    const response = await app.inject({
      method: "POST",
      url: `/v1/discussions/${discussionId}/reply`,
      payload: { user_id: "learner", option_id: "old" },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ error: "invalid_option_id" });
    expect(repository.addMessage).not.toHaveBeenCalled();
    expect(respond).not.toHaveBeenCalled();
    await app.close();
  });

  it.each([
    { user_id: "learner" },
    { user_id: "learner", message: "Custom reply", option_id: "data" },
  ])("requires exactly one of message or option_id", async (payload) => {
    const repository = makeRepository();
    const app = createApp(config, repository as never, {
      respond: async () => ({ message: "unused", options: [] }),
    }, courseRepository, undefined, createTestAuth());

    const response = await app.inject({
      method: "POST",
      url: `/v1/discussions/${discussionId}/reply`,
      payload,
    });

    expect(response.statusCode).toBe(400);
    expect(repository.getDiscussion).not.toHaveBeenCalled();
    await app.close();
  });
});
