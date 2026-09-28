import { describe, expect, it } from "vitest";
import type { StructuredLlmClient } from "../llm/index.js";
import type { LessonPlan } from "../teacher/course.schema.js";
import { categorySortConfigSchema, quizConfigSchema, terractiveActivitySchema, type TerractiveActivity } from "./terractive.schema.js";
import { TerractiveService } from "./terractive.service.js";
import { TerractiveTemplateRenderer } from "./template.renderer.js";

const activities: TerractiveActivity[] = [
  terractiveActivitySchema.parse({
    lesson_id: "quiz-lesson",
    type: "quiz",
    config: {
      title: "Quiz activity",
      questions: [
        { id: "q1", type: "single", prompt: "Pick A", options: [{ id: "a", text: "A", correct: true }, { id: "b", text: "B" }], explanation: "A is correct." },
        { id: "q2", type: "text", prompt: "Type A", accepted: ["A"], explanation: "The answer is A." },
      ],
    },
  }),
  terractiveActivitySchema.parse({
    lesson_id: "puzzle-lesson",
    type: "mini_puzzle",
    config: {
      title: "Puzzle activity",
      instruction: "Order the steps.",
      items: [
        { id: "s1", text: "First", position: 1 },
        { id: "s2", text: "Second", position: 2 },
        { id: "s3", text: "Third", position: 3 },
      ],
    },
  }),
  terractiveActivitySchema.parse({
    lesson_id: "matching-lesson",
    type: "arrow_matching",
    config: {
      title: "Matching activity",
      instruction: "Connect each pair.",
      left: [{ id: "l1", text: "One" }, { id: "l2", text: "Two" }, { id: "l3", text: "Three" }],
      right: [{ id: "r1", text: "1" }, { id: "r2", text: "2" }, { id: "r3", text: "3" }],
      pairs: [{ left: "l1", right: "r1" }, { left: "l2", right: "r2" }, { left: "l3", right: "r3" }],
    },
  }),
  terractiveActivitySchema.parse({
    lesson_id: "sort-lesson",
    type: "category_sort",
    config: {
      title: "Sort activity",
      instruction: "Sort each item.",
      categories: [{ id: "odd", text: "Odd" }, { id: "even", text: "Even" }],
      items: [
        { id: "i1", text: "One", category: "odd" },
        { id: "i2", text: "Two", category: "even" },
        { id: "i3", text: "Three", category: "odd" },
        { id: "i4", text: "Four", category: "even" },
      ],
    },
  }),
  terractiveActivitySchema.parse({
    lesson_id: "memory-lesson",
    type: "memory_match",
    config: {
      title: "Memory activity",
      instruction: "Find each pair.",
      pairs: [
        { id: "p1", a: "One", b: "1" },
        { id: "p2", a: "Two", b: "2" },
        { id: "p3", a: "Three", b: "3" },
      ],
    },
  }),
];

describe("Terractive contracts", () => {
  it("sends the LLM a compact lesson prompt", async () => {
    let prompt = "";
    let system = "";
    let maxOutputTokens: number | undefined;
    const llm: StructuredLlmClient = {
      generate: async (schema, input) => {
        prompt = input.prompt;
        system = input.system;
        maxOutputTokens = input.maxOutputTokens;
        return schema.parse(activities[0]);
      },
    };
    const lesson: LessonPlan = {
      id: "quiz-lesson",
      title: "Quiz lesson",
      objective: "Recognize the correct answer.",
      explanation: "A short explanation.",
      key_points: ["Point one", "Point two"],
      example: "Example",
      activity: { type: "quiz", learning_goal: "Recall the lesson.", instruction: "Answer the questions." },
    };

    await new TerractiveService(llm).createActivities([lesson]);

    expect(JSON.parse(prompt)).toMatchObject({
      id: "quiz-lesson",
      activity: { type: "quiz" },
    });
    expect(prompt.length).toBeLessThan(800);
    expect(prompt).not.toContain("explanation");
    expect(prompt).not.toContain("example");
    expect(system).toContain("exactly 3 short questions");
    expect(system).toContain("never invent a new game");
    expect(system).toContain("category_sort: 2-3 categories and 4-10 items");
    expect(maxOutputTokens).toBe(1_500);
  });

  it("accepts a ten-item category sort for a deep lesson", () => {
    const config = categorySortConfigSchema.parse({
      title: "Organize footage",
      instruction: "Sort all 10 clips.",
      categories: [{ id: "dialogue", text: "Dialogue" }, { id: "broll", text: "B-Roll" }],
      items: Array.from({ length: 10 }, (_, index) => ({
        id: `clip_${index + 1}`,
        text: `Clip ${index + 1}`,
        category: index % 2 === 0 ? "dialogue" : "broll",
      })),
    });

    expect(config.items).toHaveLength(10);
  });

  it("keeps quizzes small enough to fit the Terractive token budget", () => {
    const quizConfig = quizConfigSchema.parse(activities[0].config);
    const oversizedQuiz = {
      ...activities[0],
      config: {
        ...quizConfig,
        questions: [
          ...quizConfig.questions,
          { id: "q3", type: "text", prompt: "Type B", accepted: ["B"], explanation: "The answer is B." },
          { id: "q4", type: "text", prompt: "Type C", accepted: ["C"], explanation: "The answer is C." },
        ],
      },
    };

    expect(() => terractiveActivitySchema.parse(oversizedQuiz)).toThrow();
  });

  it.each(activities)("injects a validated $type config into its frozen engine", async (activity) => {
    const html = await new TerractiveTemplateRenderer().render(activity, "secureNonce_1234567890");
    expect(html).toContain("<!DOCTYPE html>");
    expect(html).toContain(activity.config.title);
    expect(html).toContain("script-src 'nonce-secureNonce_1234567890'");
    expect(html).toContain('<script nonce="secureNonce_1234567890">');
    expect(html).not.toContain("<script>");
  });

  it("keeps model text inert inside the generated activity document", async () => {
    const hostile = {
      ...activities[0],
      config: {
        ...activities[0].config,
        title: '</script><script>globalThis.compromised = true</script>',
      },
    } as typeof activities[0];

    const html = await new TerractiveTemplateRenderer().render(hostile, "secureNonce_1234567890");

    expect(html).not.toContain("</script><script>globalThis.compromised");
    expect(html).toContain("\\u003c/script>\\u003cscript>globalThis.compromised");
  });

  it("rejects category items that point to an unknown category", () => {
    expect(() => categorySortConfigSchema.parse({
      title: "Invalid sort",
      instruction: "Sort",
      categories: [{ id: "a", text: "A" }, { id: "b", text: "B" }],
      items: [
        { id: "i1", text: "One", category: "missing" },
        { id: "i2", text: "Two", category: "a" },
        { id: "i3", text: "Three", category: "b" },
        { id: "i4", text: "Four", category: "a" },
      ],
    })).toThrow();
  });

  it("normalizes a provider that JSON-encodes a valid activity config", () => {
    const parsed = terractiveActivitySchema.parse({
      lesson_id: "encoded-quiz",
      type: "quiz",
      config: JSON.stringify({
        title: "Encoded quiz",
        questions: [
          { id: "q1", type: "single", prompt: "Pick A", options: [{ id: "a", text: "A", correct: true }, { id: "b", text: "B" }], explanation: "A is correct." },
          { id: "q2", type: "text", prompt: "Type A", accepted: ["A"], explanation: "The answer is A." },
        ],
      }),
    });

    expect(parsed.config.title).toBe("Encoded quiz");
  });

  it("normalizes a provider config string missing its opening object characters", () => {
    const config = JSON.stringify({
      title: "Repaired quiz",
      questions: [
        { id: "q1", type: "single", prompt: "Pick A", options: [{ id: "a", text: "A", correct: true }, { id: "b", text: "B" }], explanation: "A is correct." },
        { id: "q2", type: "text", prompt: "Type A", accepted: ["A"], explanation: "The answer is A." },
      ],
    }).slice(2);

    const parsed = terractiveActivitySchema.parse({ lesson_id: "repaired-quiz", type: "quiz", config });

    expect(parsed.config.title).toBe("Repaired quiz");
  });
});
