import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "./app.js";
import type { AppConfig } from "./config.js";
import { DiscussionRepository } from "./genie/genie.repository.js";
import type { LlmClient, StructuredLlmClient } from "./llm/index.js";
import { CourseRepository } from "./teacher/course.repository.js";
import { createTestAuth } from "./test/test-auth.js";

const databaseUrl = process.env.INTEGRATION_DATABASE_URL;

if (!databaseUrl) {
  describe.skip("discussion API with Neon", () => {});
} else {
describe("discussion API with Neon", () => {
  const userId = `api-e2e-${randomUUID()}`;
  const otherUserId = `api-e2e-other-${randomUUID()}`;
  const config: AppConfig = {
    DATABASE_URL: databaseUrl!,
    CLERK_SECRET_KEY: "sk_test_dummy",
    CLERK_PUBLISHABLE_KEY: "pk_test_dummy",
    CLERK_AUTHORIZED_PARTIES: ["http://localhost:5173"],
    CLERK_CLOCK_SKEW_MS: 5000,
    CLERK_USER_SYNC_INTERVAL_MS: 300000,
    LLM_PROVIDER: "openai",
    LLM_MODEL: "test-model",
    GENIE_MAX_QUESTIONS: 4,
    PORT: 3000,
    DATABASE_ENABLE_WARMUP: "false",
    DATABASE_WARMUP_TIMEOUT_MS: 5000,
  };
  const llm: LlmClient & StructuredLlmClient = {
    respond: async (history) => ({
      message: `Reply to: ${history.at(-1)?.content}`,
      options: [{ id: "continue", label: "Continue", value: "Continue learning" }],
    }),
    generate: async (schema, input) => schema.parse(input.system.includes("Edufinity Teacher") ? {
      title: "TypeScript Type Safety",
      mission: "Use TypeScript types to prevent mistakes in a small project.",
      summary: "Learn a practical type pattern and reinforce it through retrieval.",
      audience_level: "beginner",
      estimated_minutes: 15,
      learning_objectives: ["Declare and use a typed object."],
      lessons: [{
        id: "typed-object",
        title: "Describe an Object",
        objective: "Create an object whose fields TypeScript checks.",
        explanation: "An object type describes the field names and value types an object must contain.",
        key_points: [
          "Field names are checked.",
          "Field value types are checked.",
          "Type errors are reported before the program runs.",
        ],
        example: "const learner: { name: string } = { name: 'Ada' };",
        activity: {
          type: "memory_match",
          learning_goal: "Match TypeScript object syntax to its purpose.",
          instruction: "Match each syntax fragment to its meaning.",
        },
      }],
      follow_up_courses: [
        { title: "TypeScript Unions", level: "beginner", outcome: "Model values with safe alternatives.", learning_request: "Teach me TypeScript union types." },
        { title: "TypeScript Generics", level: "intermediate", outcome: "Build reusable typed functions.", learning_request: "Teach me practical TypeScript generics." },
        { title: "Type-Safe APIs", level: "intermediate", outcome: "Validate data at an API boundary.", learning_request: "Teach me to build a type-safe TypeScript API." },
      ],
      resources: [],
    } : {
        lesson_id: "typed-object",
        type: "category_sort",
        config: {
          title: "Type Sort",
          instruction: "Sort each value by its TypeScript type.",
          settings: { passingScore: 0.7, allowRetry: true, shuffleItems: true },
          categories: [
            { id: "string", text: "String" },
            { id: "number", text: "Number" },
          ],
          items: [
            { id: "i1", text: "Ada", category: "string" },
            { id: "i2", text: "42", category: "number" },
            { id: "i3", text: "TypeScript", category: "string" },
            { id: "i4", text: "7", category: "number" },
          ],
        },
    }),
  };
  const repository = new DiscussionRepository(databaseUrl!);
  const courseRepository = new CourseRepository(databaseUrl!);
  const app = createApp(config, repository, llm, courseRepository, undefined, createTestAuth(userId));

  beforeAll(async () => {
    await app.ready();
    await repository.warmupDatabase();
  });
  afterAll(async () => {
    await Promise.all([
      repository.deleteDiscussionsForUser(userId),
      repository.deleteDiscussionsForUser(otherUserId),
    ]);
    await courseRepository.deleteCoursesForUser(userId);
    await app.close();
  });

  it("serves health, starts a discussion, replies, and lists only the user's discussion", async () => {
    const health = await app.inject({ method: "GET", url: "/health" });
    expect(health.statusCode).toBe(200);
    expect(health.json()).toMatchObject({
      status: "ok",
      database: "ok",
      responseTimeMs: expect.any(Number),
    });

    const started = await app.inject({
      method: "POST",
      url: "/v1/discussions/start_discussion",
      payload: { message: "I want to learn TypeScript" },
    });
    expect(started.statusCode).toBe(201);
    const startBody = started.json();
    expect(startBody.discussion.userId).toBe(userId);
    expect(startBody.ai_response.message).toContain("I want to learn TypeScript");

    const replied = await app.inject({
      method: "POST",
      url: `/v1/discussions/${startBody.discussion.id}/reply`,
      payload: { option_id: "continue" },
    });
    expect(replied.statusCode).toBe(200);
    expect(replied.json().ai_response.message).toContain("Continue learning");

    const history = await repository.getHistory(startBody.discussion.id);
    const selectedReply = history.filter(({ role }) => role === "user").at(-1);
    expect(selectedReply).toMatchObject({
      content: "Continue learning",
      selectedOptionId: "continue",
    });

    await repository.createDiscussion(otherUserId, "A different learner's private discussion");
    const listed = await app.inject({ method: "GET", url: "/v1/discussions" });
    expect(listed.statusCode).toBe(200);
    expect(listed.json().discussions).toHaveLength(1);
    expect(listed.json().discussions[0].id).toBe(startBody.discussion.id);

    const requestedCourse = await app.inject({
      method: "POST",
      url: `/v1/discussions/${startBody.discussion.id}/reply`,
      payload: { option_id: "create_course" },
    });
    expect(requestedCourse.statusCode).toBe(200);
    expect(requestedCourse.json().ai_response.options).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: "quick" }),
      expect.objectContaining({ id: "drill" }),
      expect.objectContaining({ id: "deep" }),
    ]));

    const createdCourse = await app.inject({
      method: "POST",
      url: `/v1/discussions/${startBody.discussion.id}/reply`,
      payload: { option_id: "quick" },
    });
    expect(createdCourse.statusCode).toBe(200);
    const courseBody = createdCourse.json();
    expect(courseBody.course.document.activities[0].type).toBe("category_sort");
    expect(courseBody.ai_response.message).toBe("Your interactive course is ready.");

    const courseFile = await app.inject({
      method: "GET",
      url: `${courseBody.file.url}`,
    });
    expect(courseFile.statusCode).toBe(200);
    expect(courseFile.headers["content-type"]).toContain("text/html");
    expect(courseFile.body).toContain("TypeScript Type Safety");
  }, 30_000);
});
}
