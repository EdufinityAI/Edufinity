import type { z } from "zod";
import { describe, expect, it, vi } from "vitest";
import { createApp } from "../app.js";
import type { AppConfig } from "../config.js";
import type { StructuredLlmClient } from "../llm/index.js";
import { createTestAuth } from "../test/test-auth.js";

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

const coursePlan = {
  title: "Python Loops in Practice",
  mission: "Use loops to automate a repetitive school task.",
  summary: "Learn one loop pattern, apply it, and check your understanding.",
  audience_level: "beginner",
  estimated_minutes: 15,
  learning_objectives: ["Use a for loop to process every item in a list."],
  lessons: [{
    id: "loop-basics",
    title: "Recall Loop Syntax",
    objective: "Write a for loop that visits every item once.",
    explanation: "A for loop binds each list item to a name and runs the indented block.",
    key_points: ["The loop visits items in order.", "Indentation defines the repeated block.", "Loop variables can have any valid name."],
    example: "for subject in subjects: print(subject)",
    misconception: "Loops only work with list objects, not strings or tuples.",
    estimated_minutes: 7,
    activity: {
      type: "quiz",
      learning_goal: "Recognize how a Python for loop processes a list.",
      instruction: "Answer both questions and review the feedback.",
      expected_outcome: "Correctly identify loop behavior.",
      validation: "Score ≥70% on all questions.",
    },
  }, {
    id: "loop-practice",
    title: "Practice Loop Control",
    objective: "Choose the loop structure that matches a repeated task.",
    explanation: "A loop repeats the same operation for each item in a collection.",
    key_points: ["Loops reduce repeated code.", "Each iteration handles one item.", "Loop range controls iteration count."],
    example: "for subject in subjects: print(subject)",
    misconception: "You must manually increment a counter in every loop.",
    estimated_minutes: 8,
    activity: {
      type: "memory_match",
      learning_goal: "Match loop terms to their roles.",
      instruction: "Match each loop term to its meaning.",
      expected_outcome: "Match all 3 loop term pairs correctly.",
      validation: "All pairs matched correctly.",
    },
  }],
  follow_up_courses: [
    { title: "Python While Loops", level: "beginner", outcome: "Repeat work until a condition changes.", learning_request: "Teach me Python while loops with safe stopping conditions." },
    { title: "Python List Comprehensions", level: "intermediate", outcome: "Transform lists with concise expressions.", learning_request: "Teach me practical Python list comprehensions." },
    { title: "File Automation with Python", level: "intermediate", outcome: "Automate a small file-processing workflow.", learning_request: "Teach me to automate file processing with Python." },
  ],
  resources: [],
};

const activity = {
    lesson_id: "loop-basics",
    type: "quiz",
    config: {
      title: "Loop Check",
      settings: {
        feedback: "after-each",
        passingScore: 0.7,
        allowRetry: true,
        showExplanations: true,
      },
      questions: [
        {
          id: "q1",
          type: "single",
          prompt: "What does a for loop process?",
          options: [
            { id: "a", text: "Each list item", correct: true },
            { id: "b", text: "Only one item", correct: false },
          ],
          explanation: "The loop visits every item in the iterable.",
          points: 1,
        },
        {
          id: "q2",
          type: "text",
          prompt: "Which keyword starts this loop?",
          accepted: ["for"],
          explanation: "Python for loops start with the for keyword.",
          points: 1,
        },
      ],
    },
};

const nextActivity = {
  lesson_id: "loop-practice",
  type: "memory_match",
  config: {
    title: "Loop Terms",
    instruction: "Match each loop term to its meaning.",
    settings: { allowRetry: true, shuffleCards: true },
    pairs: [
      { id: "p1", a: "for", b: "Starts a loop" },
      { id: "p2", a: "item", b: "Current value" },
      { id: "p3", a: "subjects", b: "Collection to visit" },
    ],
  },
};

const followUpCoursePlan = {
  ...coursePlan,
  title: "Python While Loops",
  mission: "Use a while loop that stops safely when its job is complete.",
  summary: "Build on for loops by repeating work until a condition changes.",
  estimated_minutes: 10,
  learning_objectives: ["Write a while loop with a safe stopping condition."],
  lessons: [{
    ...coursePlan.lessons[0],
    id: "while-loop-basics",
    title: "Stop a While Loop Safely",
    objective: "Write a while loop with a safe stopping condition.",
    explanation: "A while loop repeats while its condition remains true. Its work must eventually change that condition.",
    key_points: ["Check the condition first.", "Change the condition inside.", "Test the stopping case."],
    example: "while tasks_left > 0: tasks_left -= 1",
    misconception: "A while loop does not stop unless its condition becomes false.",
    activity: {
      type: "quiz",
      learning_goal: "Recognize a safe stopping condition.",
      instruction: "Choose the loop that eventually stops.",
      expected_outcome: "Identify the safe loop.",
      validation: "Score at least 70%.",
    },
  }],
};

const followUpActivity = {
  ...activity,
  lesson_id: "while-loop-basics",
  config: { ...activity.config, title: "While Loop Safety Check" },
};

describe("course connector API", () => {
  it("creates, persists, and downloads a self-contained interactive course", async () => {
    let teacherGeneration = 0;
    let activityGeneration = 0;
    const outputBudgets: Array<number | undefined> = [];
    const generate: StructuredLlmClient["generate"] = async <T>(
      schema: z.ZodType<T>,
      input: { system: string; prompt: string; maxOutputTokens?: number },
    ) => {
      outputBudgets.push(input.maxOutputTokens);
      if (input.system.includes("Edufinity Explicator")) {
        return schema.parse({
          explanation: "A for loop takes one item at a time and runs the indented instructions for it.",
          analogy: "It is like checking each subject on a school timetable.",
          check_question: "What does the loop variable represent during one iteration?",
        });
      }
      if (input.system.includes("Edufinity Teacher")) {
        const output = teacherGeneration++ === 0 ? coursePlan : followUpCoursePlan;
        expect(() => schema.parse({
          ...output,
          lessons: [...output.lessons, { ...output.lessons[0], id: "extra-lesson" }],
        })).toThrow();
        return schema.parse(output);
      }

      const output = [activity, nextActivity, followUpActivity][activityGeneration++];
      return schema.parse(output);
    };
    let createdCourseCount = 0;
    let storedCourse: Record<string, unknown> | undefined;
    const courseRepository = {
      createCourse: vi.fn(async (input) => {
        storedCourse = {
          id: createdCourseCount++ === 0
            ? "6ba7b810-9dad-11d1-80b4-00c04fd430c8"
            : "6ba7b810-9dad-11d1-80b4-00c04fd430c9",
          ...input,
          status: "ready",
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
        };
        return storedCourse;
      }),
      listCourses: vi.fn(async (userId: string) => storedCourse?.userId === userId ? [storedCourse] : []),
      getCourse: vi.fn(async (_id: string, userId: string) => storedCourse?.userId === userId ? storedCourse : null),
      updateCourseDocument: vi.fn(async (_id: string, _userId: string, document: unknown, htmlContent: string) => {
        storedCourse = { ...storedCourse, document, htmlContent, updatedAt: "2026-01-01T00:01:00.000Z" };
        return storedCourse;
      }),
      completeLesson: vi.fn(async (_id: string, _userId: string, lessonId: string) => {
        const currentDocument = storedCourse?.document as { completedLessonIds?: string[] };
        const completedLessonIds = currentDocument.completedLessonIds ?? [];
        storedCourse = {
          ...storedCourse,
          document: {
            ...currentDocument,
            completedLessonIds: completedLessonIds.includes(lessonId)
              ? completedLessonIds
              : [...completedLessonIds, lessonId],
          },
          updatedAt: "2026-01-01T00:02:00.000Z",
        };
        return storedCourse;
      }),
    };
    const discussionRepository = {};
    const app = createApp(
      config,
      discussionRepository as never,
      { respond: async () => ({ message: "unused", options: [] }), generate },
      courseRepository as never,
      undefined,
      createTestAuth(),
    );

    const created = await app.inject({
      method: "POST",
      url: "/v1/courses",
      payload: {
        learning_request: "I want to use Python loops for school tasks",
        source_type: "learning_path",
        lesson_count: 2,
      },
    });

    expect(created.statusCode).toBe(201);
    expect(created.json()).toMatchObject({
      course: {
        title: "Python Loops in Practice",
        document: {
          schemaVersion: 1,
          activities: [{ type: "quiz" }, { type: "memory_match" }],
        },
        progress: {
          generated_lessons: 2,
          completed_lessons: 0,
          total_lessons: 2,
          next_lesson_available: false,
          follow_up_available: true,
        },
      },
      file: { name: "python-loops-in-practice.html", mime_type: "text/html" },
    });

    const listed = await app.inject({ method: "GET", url: "/v1/courses" });
    expect(listed.statusCode).toBe(200);
    expect(listed.json()).toEqual({
      courses: [expect.objectContaining({
        id: "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
        title: "Python Loops in Practice",
        audience_level: "beginner",
        estimated_minutes: 15,
        progress: {
          generated_lessons: 2,
          completed_lessons: 0,
          total_lessons: 2,
          next_lesson_available: false,
          follow_up_available: true,
        },
      })],
    });
    expect(courseRepository.listCourses).toHaveBeenCalledWith("learner");

    const renderedActivity = await app.inject({
      method: "GET",
      url: "/v1/courses/6ba7b810-9dad-11d1-80b4-00c04fd430c8/activities/loop-basics",
    });
    expect(renderedActivity.statusCode).toBe(200);
    expect(renderedActivity.json().document).toContain("<!DOCTYPE html>");
    expect(renderedActivity.json().document).toContain("const QUIZ_CONFIG =");
    expect(renderedActivity.json().document).toContain("Loop Check");

    const unknownActivity = await app.inject({
      method: "GET",
      url: "/v1/courses/6ba7b810-9dad-11d1-80b4-00c04fd430c8/activities/not-a-lesson",
    });
    expect(unknownActivity.statusCode).toBe(404);
    expect(unknownActivity.json()).toEqual({ error: "activity_not_found" });

    const unavailableLesson = await app.inject({
      method: "POST",
      url: "/v1/courses/6ba7b810-9dad-11d1-80b4-00c04fd430c8/lessons/not-a-lesson/complete",
      payload: {},
    });
    expect(unavailableLesson.statusCode).toBe(400);
    expect(unavailableLesson.json()).toEqual({ error: "lesson_not_available" });

    const completedLesson = await app.inject({
      method: "POST",
      url: "/v1/courses/6ba7b810-9dad-11d1-80b4-00c04fd430c8/lessons/loop-basics/complete",
      payload: {},
    });
    expect(completedLesson.statusCode).toBe(200);
    expect(completedLesson.json()).toMatchObject({
      course: {
        document: { completedLessonIds: ["loop-basics"] },
        progress: { completed_lessons: 1, total_lessons: 2 },
      },
    });

    const completedAgain = await app.inject({
      method: "POST",
      url: "/v1/courses/6ba7b810-9dad-11d1-80b4-00c04fd430c8/lessons/loop-basics/complete",
      payload: {},
    });
    expect(completedAgain.json().course.progress.completed_lessons).toBe(1);

    const followUpChoices = await app.inject({
      method: "POST",
      url: "/v1/courses/6ba7b810-9dad-11d1-80b4-00c04fd430c8/next-lesson",
      payload: {},
    });
    expect(followUpChoices.statusCode).toBe(200);
    const followUpChoicesBody = followUpChoices.json();
    expect(followUpChoicesBody).toMatchObject({
      action: "follow_up_selection_required",
      follow_up_options: [
        {
          id: expect.stringMatching(/^suggestion_[a-f0-9]{16}$/),
          title: "Python While Loops",
          learning_request: "Teach me Python while loops with safe stopping conditions.",
        },
        { id: expect.stringMatching(/^suggestion_[a-f0-9]{16}$/), title: "Python List Comprehensions" },
        { id: expect.stringMatching(/^suggestion_[a-f0-9]{16}$/), title: "File Automation with Python" },
      ],
    });
    const suggestionIds = followUpChoicesBody.follow_up_options.map(({ id }: { id: string }) => id);
    expect(new Set(suggestionIds).size).toBe(3);

    const downloaded = await app.inject({
      method: "GET",
      url: "/v1/courses/6ba7b810-9dad-11d1-80b4-00c04fd430c8/file",
    });
    expect(downloaded.statusCode).toBe(200);
    expect(downloaded.headers["content-type"]).toContain("text/html");
    expect(downloaded.headers["content-disposition"]).toContain("inline");
    expect(downloaded.headers["content-security-policy"]).toContain("script-src 'self' 'nonce-");
    expect(downloaded.headers["x-content-type-options"]).toBe("nosniff");
    expect(downloaded.body).toContain("Python Loops in Practice");
    expect(downloaded.body).toContain("Recall Loop Syntax");
    expect(downloaded.body).toContain("Practice Loop Control");
    expect(downloaded.body).toContain("srcdoc=");
    expect(downloaded.body).toContain("QUIZ_CONFIG");
    expect(downloaded.body).toContain("Continue learning");
    expect(downloaded.body).toContain("Python While Loops");
    expect(downloaded.body).toContain("Explain selection");
    expect(downloaded.body).toContain("Explicator");
    expect(downloaded.body).toContain("/explicate");
    expect(downloaded.body).not.toContain("activityDocuments");
    const outerScript = downloaded.body.match(/<script nonce="[A-Za-z0-9_-]+">([\s\S]*?)<\/script>\s*<\/body>/)?.[1];
    expect(outerScript).toBeDefined();
    expect(() => Function(outerScript!)).not.toThrow();

    const invalidExplication = await app.inject({
      method: "POST",
      url: "/v1/courses/6ba7b810-9dad-11d1-80b4-00c04fd430c8/explicate",
      payload: { user_id: "learner", selected_text: "   " },
    });
    expect(invalidExplication.statusCode).toBe(400);

    courseRepository.getCourse.mockClear();
    const spoofedUserId = await app.inject({
      method: "GET",
      url: "/v1/courses/6ba7b810-9dad-11d1-80b4-00c04fd430c8?user_id=another-learner",
    });
    expect(spoofedUserId.statusCode).toBe(200);
    expect(courseRepository.getCourse).toHaveBeenCalledWith(
      "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
      "learner",
    );

    const explained = await app.inject({
      method: "POST",
      url: "/v1/courses/6ba7b810-9dad-11d1-80b4-00c04fd430c8/explicate",
      payload: {
        selected_text: "A for loop binds each list item to a name.",
        lesson_id: "loop-basics",
      },
    });
    expect(explained.statusCode).toBe(200);
    expect(explained.json()).toEqual({
      explication: {
        selected_text: "A for loop binds each list item to a name.",
        explanation: "A for loop takes one item at a time and runs the indented instructions for it.",
        analogy: "It is like checking each subject on a school timetable.",
        check_question: "What does the loop variable represent during one iteration?",
      },
    });

    const legacyIndexFollowUp = await app.inject({
      method: "POST",
      url: "/v1/courses/6ba7b810-9dad-11d1-80b4-00c04fd430c8/next-lesson",
      payload: { follow_up_index: 1 },
    });
    expect(legacyIndexFollowUp.statusCode).toBe(400);
    expect(legacyIndexFollowUp.json()).toMatchObject({ error: "invalid_request" });

    const invalidFollowUp = await app.inject({
      method: "POST",
      url: "/v1/courses/6ba7b810-9dad-11d1-80b4-00c04fd430c8/next-lesson",
      payload: { suggestion_id: "suggestion_0000000000000000" },
    });
    expect(invalidFollowUp.statusCode).toBe(400);
    expect(invalidFollowUp.json()).toEqual({ error: "invalid_follow_up_selection" });

    const selectedFollowUp = await app.inject({
      method: "POST",
      url: "/v1/courses/6ba7b810-9dad-11d1-80b4-00c04fd430c8/next-lesson",
      payload: { suggestion_id: suggestionIds[0] },
    });
    expect(selectedFollowUp.statusCode).toBe(201);
    expect(selectedFollowUp.json()).toMatchObject({
      action: "follow_up_course_created",
      selected_follow_up: {
        id: suggestionIds[0],
        title: "Python While Loops",
        learning_request: "Teach me Python while loops with safe stopping conditions.",
      },
      course: {
        id: "6ba7b810-9dad-11d1-80b4-00c04fd430c9",
        source_type: "learning_request",
        title: "Python While Loops",
        progress: {
          generated_lessons: 1,
          total_lessons: 1,
          next_lesson_available: false,
          follow_up_available: true,
        },
      },
      file: { name: "python-while-loops.html" },
    });
    expect(courseRepository.createCourse).toHaveBeenLastCalledWith(expect.objectContaining({
      userId: "learner",
      sourceType: "learning_request",
      learningRequest: "Teach me Python while loops with safe stopping conditions.",
    }));

    expect(outputBudgets).toEqual([2800, 1500, 800, 450, 2000, 1500]);
    await app.close();
  });
});
