import { describe, expect, it } from "vitest";
import { coursePlanSchema } from "./course.schema.js";

describe("Teacher course schema", () => {
  it("accepts stable uppercase lesson identifiers returned by structured models", () => {
    const result = coursePlanSchema.safeParse({
      title: "Python Loops",
      mission: "Automate a repetitive task.",
      summary: "Learn and practise one loop pattern.",
      audience_level: "beginner",
      estimated_minutes: 15,
      learning_objectives: ["Write a basic loop."],
      lessons: [{
        id: "L1",
        title: "Loop Basics",
        objective: "Write a loop.",
        explanation: "A loop repeats a block for each item.",
        key_points: ["It visits each item.", "The body is indented.", "Loop syntax varies by type."],
        example: "for item in items: print(item)",
        misconception: "Loops only work with lists, not strings or numbers.",
        estimated_minutes: 10,
        activity: {
          type: "quiz",
          learning_goal: "Recognize loop structure.",
          instruction: "Answer the questions.",
          expected_outcome: "Identify the correct loop type for a scenario.",
          validation: "Score ≥75% on all 5 questions.",
        },
      }],
      follow_up_courses: followUpCourses,
      resources: [],
    });

    expect(result.success).toBe(true);
  });

  it("accepts detailed activity instructions produced by the teacher model", () => {
    const result = coursePlanSchema.safeParse({
      title: "Python Loops",
      mission: "Automate a repetitive task.",
      summary: "Learn and practise one loop pattern.",
      audience_level: "beginner",
      estimated_minutes: 15,
      learning_objectives: ["Write a basic loop."],
      lessons: [{
        id: "loops_activity",
        title: "Loop Basics",
        objective: "Write a loop.",
        explanation: "A loop repeats a block for each item.",
        key_points: ["It visits each item.", "The body is indented.", "Loop condition controls iteration."],
        example: "for item in items: print(item)",
        misconception: "All loops require a manual counter variable.",
        estimated_minutes: 12,
        activity: {
          type: "quiz",
          learning_goal: "Recognize loop structure.",
          instruction: "Read each automation scenario, identify whether a for loop or while loop is the best fit, explain your choice, predict the output of the provided snippet, and then compare your response with the feedback. Repeat the exercise after changing one input so you can verify that you understand how the loop condition affects execution.",
          expected_outcome: "Correctly identify loop types and explain when to use each.",
          validation: "Answer 4 out of 5 scenario questions correctly.",
        },
      }],
      follow_up_courses: followUpCourses,
      resources: [],
    });

    expect(result.success).toBe(true);
  });
});

const followUpCourses = [
  { title: "While Loops", level: "beginner", outcome: "Repeat until a condition changes.", learning_request: "Teach me Python while loops." },
  { title: "List Comprehensions", level: "intermediate", outcome: "Transform lists concisely.", learning_request: "Teach me Python list comprehensions." },
  { title: "File Automation", level: "intermediate", outcome: "Automate file processing.", learning_request: "Teach me Python file automation." },
] as const;
