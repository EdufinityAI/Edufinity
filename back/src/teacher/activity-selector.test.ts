import { describe, expect, it } from "vitest";
import type { LessonPlan } from "./course.schema.js";
import { selectLessonActivities } from "./activity-selector.js";

describe("Teacher activity selector", () => {
  it("turns a procedural lesson into a sequence puzzle", () => {
    const [lesson] = selectLessonActivities([createLesson({
      objective: "Order the steps in a deployment workflow.",
      activityType: "quiz",
    })]);

    expect(lesson.activity.type).toBe("mini_puzzle");
    expect(lesson.activity.instruction).toContain("Arrange the steps");
  });

  it("uses distinct activities across a multi-lesson course", () => {
    const lessons = selectLessonActivities([
      createLesson({ id: "one", activityType: "quiz" }),
      createLesson({ id: "two", activityType: "quiz" }),
      createLesson({ id: "three", activityType: "quiz" }),
    ]);

    expect(new Set(lessons.map(({ activity }) => activity.type)).size).toBe(3);
    expect(lessons.map(({ activity }) => activity.type)).toEqual(["quiz", "mini_puzzle", "arrow_matching"]);
  });

  it("keeps a fitting non-quiz Teacher choice", () => {
    const [lesson] = selectLessonActivities([createLesson({ activityType: "memory_match" })]);
    expect(lesson.activity.type).toBe("memory_match");
  });

  it("includes multiple knowledge-check quizzes in a deep course", () => {
    const lessons = selectLessonActivities(Array.from({ length: 5 }, (_, index) => createLesson({
      id: `deep-${index + 1}`,
      activityType: "memory_match",
    })), "deep");

    expect(lessons.map(({ activity }) => activity.type)).toEqual([
      "memory_match",
      "quiz",
      "mini_puzzle",
      "arrow_matching",
      "quiz",
    ]);
  });

  it("finishes a drill course with an interactive quiz", () => {
    const lessons = selectLessonActivities(Array.from({ length: 3 }, (_, index) => createLesson({
      id: `drill-${index + 1}`,
      activityType: "memory_match",
    })), "drill");

    expect(lessons.at(-1)?.activity.type).toBe("quiz");
  });

  it("supports a one-lesson drill selected from a narrow scope", () => {
    const lessons = selectLessonActivities([createLesson({
      id: "focused-drill",
      activityType: "memory_match",
    })], "drill");

    expect(lessons).toHaveLength(1);
    expect(lessons[0].activity.type).toBe("quiz");
  });
});

function createLesson(input: {
  id?: string;
  objective?: string;
  activityType: LessonPlan["activity"]["type"];
}): LessonPlan {
  return {
    id: input.id ?? "lesson",
    title: "Core lesson",
    objective: input.objective ?? "Build practical understanding.",
    explanation: "Learn the core idea and apply it.",
    key_points: ["Understand the idea.", "Apply the idea."],
    example: "A short example.",
    activity: {
      type: input.activityType,
      learning_goal: "Demonstrate practical understanding.",
      instruction: "Complete the activity.",
    },
  };
}
