import type { ApiClient } from "@/api/api-client";
import { describe, expect, it, vi } from "vitest";
import { LearningService } from "@/services/learning-service";

describe("LearningService", () => {
  it("lists saved courses and opens a selected course", async () => {
    const request = vi.fn().mockResolvedValue({});
    const service = new LearningService({ request } as unknown as ApiClient);

    await service.listCourses();
    await service.getCourse("course-1");

    expect(request).toHaveBeenNthCalledWith(1, "/v1/courses", expect.objectContaining({ parser: expect.any(Function) }));
    expect(request).toHaveBeenNthCalledWith(2, "/v1/courses/course-1", expect.objectContaining({ parser: expect.any(Function) }));
  });

  it("starts a tutor discussion with the learner's message", async () => {
    const request = vi.fn().mockResolvedValue({});
    const service = new LearningService({ request } as unknown as ApiClient);

    await service.startDiscussion("Teach me astronomy");

    expect(request).toHaveBeenCalledWith(
      "/v1/discussions/start_discussion",
      expect.objectContaining({
        method: "POST",
        body: { user_id: "current-user", message: "Teach me astronomy" },
      }),
    );
  });

  it("keeps option replies distinct from custom messages", async () => {
    const request = vi.fn().mockResolvedValue({});
    const service = new LearningService({ request } as unknown as ApiClient);

    await service.reply("discussion-1", { optionId: "deep" });

    expect(request).toHaveBeenCalledWith(
      "/v1/discussions/discussion-1/reply",
      expect.objectContaining({ body: { user_id: "current-user", option_id: "deep" } }),
    );
  });

  it("sends selected lesson text to the explainer", async () => {
    const request = vi.fn().mockResolvedValue({});
    const service = new LearningService({ request } as unknown as ApiClient);

    await service.explicate("course-1", "A short selected passage.", "lesson-2");

    expect(request).toHaveBeenCalledWith(
      "/v1/courses/course-1/explicate",
      expect.objectContaining({
        method: "POST",
        body: {
          user_id: "current-user",
          selected_text: "A short selected passage.",
          lesson_id: "lesson-2",
        },
        timeoutMs: 60_000,
      }),
    );
  });

  it("persists a completed lesson", async () => {
    const request = vi.fn().mockResolvedValue({});
    const service = new LearningService({ request } as unknown as ApiClient);

    await service.completeLesson("course-1", "lesson/1");

    expect(request).toHaveBeenCalledWith(
      "/v1/courses/course-1/lessons/lesson%2F1/complete",
      expect.objectContaining({
        method: "POST",
        body: { user_id: "current-user" },
      }),
    );
  });
});
