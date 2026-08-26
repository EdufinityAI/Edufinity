import type { z } from "zod";
import { describe, expect, it } from "vitest";
import type { StructuredLlmClient } from "../llm/index.js";
import { TeacherService } from "./teacher.service.js";

describe("TeacherService", () => {
  it("provides the model with explicit sequencing and learner context", async () => {
    let system = "";
    let prompt = "";
    const llm: StructuredLlmClient = {
      async generate<T>(
        schema: z.ZodType<T>,
        input: Parameters<StructuredLlmClient["generate"]>[1],
      ) {
        system = input.system;
        prompt = input.prompt;
        return schema.parse(plan) as T;
      },
    };

    await new TeacherService(llm).createCoursePlan({
      learningRequest: "Learn TypeScript fundamentals",
      sourceType: "learning_path",
      audienceLevel: "beginner",
      lessonCount: 2,
      resources: [{ title: "TypeScript handbook", url: "https://www.typescriptlang.org/docs/" }],
    });

    expect(system).toContain("If course_requirements.lesson_count is numeric, return exactly that many lessons");
    expect(system).toContain("MANDATORY: Identify ONE common misconception");
    expect(system).toContain("preferred_learning_style as the authoritative course structure");
    expect(system).toContain("silently verify");
    expect(system).toContain("a numeric lesson_count matches exactly");
    expect(JSON.parse(prompt)).toMatchObject({
      learner_context: {
        source_type: "learning_path",
        audience_level: "beginner",
        preferred_learning_style: "not specified",
      },
      course_requirements: {
        lesson_count: 2,
        progression: expect.stringContaining("lesson 1 for the essential model"),
        quality_target: expect.stringContaining("same observable objective"),
      },
      approved_resources: [{ title: "TypeScript handbook" }],
    });
  });

  it("adapts progression guidance to the requested course length", async () => {
    const prompts: Array<Record<string, unknown>> = [];
    const llm: StructuredLlmClient = {
      async generate<T>(schema: z.ZodType<T>, input: Parameters<StructuredLlmClient["generate"]>[1]) {
        prompts.push(JSON.parse(input.prompt) as Record<string, unknown>);
        return schema.parse({ ...plan, lessons: plan.lessons.slice(0, 1) }) as T;
      },
    };

    await new TeacherService(llm).createCoursePlan({
      learningRequest: "Learn TypeScript variables",
      sourceType: "learning_request",
      lessonCount: 1,
      resources: [],
    });

    expect(prompts[0]).toMatchObject({
      course_requirements: {
        progression: expect.stringContaining("one complete, standalone lesson"),
      },
    });
  });

  it("persists the selected learning style in the validated plan", async () => {
    const llm: StructuredLlmClient = {
      async generate<T>(schema: z.ZodType<T>) {
        return schema.parse({ ...plan, lessons: plan.lessons.slice(0, 1) }) as T;
      },
    };

    const result = await new TeacherService(llm).createCoursePlan({
      learningRequest: "Learn TypeScript fundamentals",
      sourceType: "learning_request",
      preferredLearningStyle: "quick",
      lessonCount: 1,
      resources: [],
    });

    expect(result.preferred_learning_style).toBe("quick");
  });

  it("passes the selected course mode explicitly and persists it", async () => {
    let system = "";
    let prompt = "";
    const llm: StructuredLlmClient = {
      async generate<T>(schema: z.ZodType<T>, input: Parameters<StructuredLlmClient["generate"]>[1]) {
        system = input.system;
        prompt = input.prompt;
        return schema.parse({ ...plan, lessons: plan.lessons.slice(0, 1) }) as T;
      },
    };

    const result = await new TeacherService(llm).createCoursePlan({
      learningRequest: "Learn TypeScript fundamentals",
      sourceType: "learning_program",
      preferredLearningStyle: "quick",
      lessonCount: 1,
      resources: [],
    });

    expect(system).toContain("quick: Create exactly 1 very short lesson with short explanations and examples");
    expect(JSON.parse(prompt)).toMatchObject({
      learner_context: { preferred_learning_style: "quick" },
      course_requirements: { lesson_count: 1 },
    });
    expect(result.preferred_learning_style).toBe("quick");
  });

  it("uses the AI-selected lesson count for a deep course", async () => {
    const outputBudgets: Array<number | undefined> = [];
    let lessonIndex = 0;
    const deepLessons = Array.from({ length: 3 }, (_, index) => ({
      ...plan.lessons[index % plan.lessons.length],
      id: `deep-lesson-${index + 1}`,
    }));
    const llm: StructuredLlmClient = {
      async generate<T>(schema: z.ZodType<T>, input: Parameters<StructuredLlmClient["generate"]>[1]) {
        outputBudgets.push(input.maxOutputTokens);
        if (input.system.includes("Create a concise course blueprint")) {
          return schema.parse({
            ...plan,
            lessons: deepLessons.map(({ id, title, objective }) => ({ id, title, objective })),
          }) as T;
        }
        return schema.parse(deepLessons[lessonIndex++]) as T;
      },
    };

    const result = await new TeacherService(llm).createCoursePlan({
      learningRequest: "Teach me video editing",
      sourceType: "learning_request",
      preferredLearningStyle: "deep",
      resources: [],
    });

    expect(outputBudgets).toEqual([2_200, 1_800, 1_800, 1_800]);
    expect(result.lessons).toHaveLength(3);
    expect(result.lessons.map(({ id }) => id)).toEqual([
      "deep-lesson-1",
      "deep-lesson-2",
      "deep-lesson-3",
    ]);
  });

  it("provides explicit personalization rules for young learners", async () => {
    let system = "";
    let prompt = "";
    const llm: StructuredLlmClient = {
      async generate<T>(
        schema: z.ZodType<T>,
        input: Parameters<StructuredLlmClient["generate"]>[1],
      ) {
        system = input.system;
        prompt = input.prompt;
        return schema.parse({
          ...plan,
          title: "Marco's Python Dinosaur Adventure",
          young_learner_profile: {
            is_child: true,
            name: "Marco",
            age: 8,
            interests: ["dinosaurs"],
          },
          lessons: plan.lessons.slice(0, 1),
        }) as T;
      },
    };

    const result = await new TeacherService(llm).createCoursePlan({
      learningRequest: "Teach my 8-year-old son Marco Python loops; he loves dinosaurs.",
      sourceType: "learning_request",
      audienceLevel: "beginner",
      lessonCount: 1,
      resources: [],
    });

    expect(system).toContain("Young learner mode:");
    expect(system).toContain("Extract an explicitly supplied child's name and interests");
    expect(system).toContain("Never invent a name, age, interest");
    expect(system).toContain("3–5 words each in young learner mode");
    expect(system).toContain("Keep each lesson to 5–12 minutes");
    expect(system).toContain("all three follow-up titles");
    expect(JSON.parse(prompt)).toMatchObject({
      learner_context: {
        request: "Teach my 8-year-old son Marco Python loops; he loves dinosaurs.",
        audience_level: "beginner",
      },
    });
    expect(result.young_learner_profile).toEqual({
      is_child: true,
      name: "Marco",
      age: 8,
      interests: ["dinosaurs"],
    });
  });
});

const plan = {
  title: "TypeScript Fundamentals",
  mission: "Use TypeScript to describe and check simple values.",
  summary: "Build a foundation, then apply it to a small typed object.",
  audience_level: "beginner",
  estimated_minutes: 20,
  learning_objectives: ["Declare a typed variable.", "Create a typed object."],
  lessons: [
    {
      id: "typed-values",
      title: "Describe Values",
      objective: "Declare a typed variable.",
      explanation: "A type states the kind of value a variable may contain.",
      key_points: ["Types describe values.", "TypeScript checks assignments.", "Types prevent runtime errors."],
      example: "const learnerName: string = 'Ada';",
      misconception: "Types only exist at compile time and slow down your code.",
      estimated_minutes: 10,
      activity: { type: "quiz", learning_goal: "Recall basic type annotations.", instruction: "Choose the annotation that matches each value.", expected_outcome: "Correctly identify type matches.", validation: "Score ≥80% on all 5 questions." },
    },
    {
      id: "typed-objects",
      title: "Describe Objects",
      objective: "Create a typed object.",
      explanation: "An object type describes the fields a value must include.",
      key_points: ["Fields have names.", "Each field has a type.", "Missing fields cause errors."],
      example: "const learner: { name: string } = { name: 'Ada' };",
      misconception: "Object types only work with simple scalar types like string and number.",
      estimated_minutes: 10,
      activity: { type: "memory_match", learning_goal: "Connect object type syntax to its purpose.", instruction: "Match each object type fragment to its purpose.", expected_outcome: "Match 8 out of 10 pairs correctly.", validation: "All 10 matches correct." },
    },
  ],
  follow_up_courses: [
    { title: "TypeScript Functions", level: "beginner", outcome: "Type function inputs and outputs.", learning_request: "Learn TypeScript functions." },
    { title: "TypeScript Unions", level: "intermediate", outcome: "Model alternative values safely.", learning_request: "Learn TypeScript unions." },
    { title: "Type-Safe APIs", level: "intermediate", outcome: "Apply types at an API boundary.", learning_request: "Learn type-safe APIs." },
  ],
};
