import { describe, expect, it, vi } from "vitest";
import { createApp } from "../../app.js";
import type { AppConfig } from "../../config.js";
import type { AiResponse, LlmClient } from "../../llm.js";

const discussionId = "6ba7b810-9dad-11d1-80b4-00c04fd430c8";
const config: AppConfig = {
  DATABASE_URL: "https://example.com",
  LLM_PROVIDER: "openai",
  LLM_MODEL: "test",
  GENIE_MAX_QUESTIONS: 4,
  PORT: 3000,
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
    const app = createApp(config, repository as never, { respond }, courseRepository);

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

  it("hands the discussion to Teacher when the learner selects create_course", async () => {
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
    );

    const response = await app.inject({
      method: "POST",
      url: `/v1/discussions/${discussionId}/reply`,
      payload: { user_id: "learner", option_id: "create_course" },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      ai_response: { message: "Your interactive course is ready." },
      course: { id: "course-id", title: "Python Course" },
      file: { url: "/course-file" },
    });
    expect(courseCreator.createCourseFromDiscussion).toHaveBeenCalledWith("learner", [
      { role: "assistant", content: "I have enough context. Would you like the course now?" },
      { role: "user", content: "Create my interactive course now" },
    ]);
    expect(respond).not.toHaveBeenCalled();
    expect(repository.addMessage.mock.calls[0][1]).toMatchObject({
      role: "user",
      selectedOptionId: "create_course",
    });
    await app.close();
  });

  it("automatically hands the discussion to Teacher after the maximum Genie questions", async () => {
    const repository = makeRepository();
    repository.getHistory.mockResolvedValue(Array.from({ length: 4 }, (_, index) => ({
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
    );

    const response = await app.inject({
      method: "POST",
      url: `/v1/discussions/${discussionId}/reply`,
      payload: { user_id: "learner", message: "I can study thirty minutes every day" },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      ai_response: { message: "Your interactive course is ready." },
      course: { id: "automatic-course" },
      file: { url: "/automatic-course-file" },
    });
    expect(courseCreator.createCourseFromDiscussion).toHaveBeenCalledWith("learner", [
      { role: "assistant", content: "Question 1?" },
      { role: "assistant", content: "Question 2?" },
      { role: "assistant", content: "Question 3?" },
      { role: "assistant", content: "Question 4?" },
      { role: "user", content: "I can study thirty minutes every day" },
    ]);
    expect(respond).not.toHaveBeenCalled();
    await app.close();
  });

  it("automatically hands the discussion to Teacher when Genie has enough context", async () => {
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
      ai_response: { message: "Your interactive course is ready.", options: [] },
      course: { id: "ready-course" },
      file: { url: "/ready-course-file" },
    });
    expect(courseCreator.createCourseFromDiscussion).toHaveBeenCalledWith("learner", [
      { role: "assistant", content: "What will you use Python for?" },
      { role: "user", content: "I am a beginner and want to automate weekly reports with Python" },
    ]);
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
    const app = createApp(config, repository as never, { respond }, courseRepository);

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
    }, courseRepository);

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
