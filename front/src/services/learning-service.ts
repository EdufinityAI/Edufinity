import {
  activityDocumentResponseSchema,
  courseResponseSchema,
  coursesResponseSchema,
  discussionsResponseSchema,
  explicationResponseSchema,
  nextLessonResponseSchema,
  replyResponseSchema,
  startDiscussionResponseSchema,
} from "@/api/schemas";
import type { ApiClient } from "@/api/api-client";

export class LearningService {
  constructor(private readonly api: ApiClient) {}

  listDiscussions() {
    return this.api.request("/v1/discussions?limit=6", {
      parser: (payload) => discussionsResponseSchema.parse(payload),
    });
  }

  listCourses() {
    return this.api.request("/v1/courses", {
      parser: (payload) => coursesResponseSchema.parse(payload),
    });
  }

  getCourse(courseId: string) {
    return this.api.request(`/v1/courses/${courseId}`, {
      parser: (payload) => courseResponseSchema.parse(payload),
    });
  }

  getActivityDocument(courseId: string, lessonId: string) {
    return this.api.request(
      `/v1/courses/${courseId}/activities/${encodeURIComponent(lessonId)}`,
      { parser: (payload) => activityDocumentResponseSchema.parse(payload) },
    );
  }

  startDiscussion(message: string) {
    return this.api.request("/v1/discussions/start_discussion", {
      method: "POST",
      body: { user_id: "current-user", message },
      parser: (payload) => startDiscussionResponseSchema.parse(payload),
    });
  }

  reply(discussionId: string, input: { message?: string; optionId?: string }) {
    return this.api.request(`/v1/discussions/${discussionId}/reply`, {
      method: "POST",
      body: {
        user_id: "current-user",
        ...(input.optionId ? { option_id: input.optionId } : { message: input.message }),
      },
      parser: (payload) => replyResponseSchema.parse(payload),
    });
  }

  nextLesson(courseId: string) {
    return this.api.request(`/v1/courses/${courseId}/next-lesson`, {
      method: "POST",
      body: { user_id: "current-user" },
      parser: (payload) => nextLessonResponseSchema.parse(payload),
    });
  }

  completeLesson(courseId: string, lessonId: string) {
    return this.api.request(`/v1/courses/${courseId}/lessons/${encodeURIComponent(lessonId)}/complete`, {
      method: "POST",
      body: { user_id: "current-user" },
      parser: (payload) => courseResponseSchema.parse(payload),
    });
  }

  explicate(courseId: string, selectedText: string, lessonId?: string) {
    return this.api.request(`/v1/courses/${courseId}/explicate`, {
      method: "POST",
      body: {
        user_id: "current-user",
        selected_text: selectedText,
        ...(lessonId ? { lesson_id: lessonId } : {}),
      },
      parser: (payload) => explicationResponseSchema.parse(payload),
      timeoutMs: 60_000,
    });
  }
}
