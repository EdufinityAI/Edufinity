import { describe, expect, it, vi } from "vitest";
import { LEARNING_MODE_QUESTION } from "../genie/learning-mode.js";
import { GenieTeacherBridge, type DiscussionTurn } from "./genie-teacher.bridge.js";

describe("GenieTeacherBridge learning modes", () => {
  it.each(["quick", "drill", "deep"] as const)("passes the %s style without forcing a lesson count", async (mode) => {
    const connector = {
      createCourse: vi.fn(async (_input: unknown) => course),
    };
    const history: DiscussionTurn[] = [
      { role: "user", content: "I want to learn Python loops." },
      { role: "assistant", content: LEARNING_MODE_QUESTION },
      { role: "user", content: `${mode}: selected learning mode` },
    ];

    await new GenieTeacherBridge(connector as never).createCourseFromDiscussion("learner", history);

    expect(connector.createCourse).toHaveBeenCalledWith(expect.objectContaining({
      user_id: "learner",
      source_type: "learning_program",
      preferred_learning_style: mode,
    }));
    expect(connector.createCourse.mock.calls[0][0]).not.toHaveProperty("lesson_count");
  });
});

const course = {
  id: "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
  userId: "learner",
  sourceType: "learning_program" as const,
  learningRequest: "Learn Python loops",
  title: "Python Loops",
  status: "ready" as const,
  document: {
    schemaVersion: 1 as const,
    plan: {
      title: "Python Loops",
      mission: "Use loops.",
      summary: "Learn loops.",
      audience_level: "beginner" as const,
      estimated_minutes: 10,
      learning_objectives: ["Use a loop."],
      lessons: [],
      follow_up_courses: [],
      resources: [],
    },
    activities: [],
  },
  htmlContent: "<!doctype html>",
  fileName: "python-loops.html",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};
