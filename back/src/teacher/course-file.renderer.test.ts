import { describe, expect, it } from "vitest";
import type { CoursePlan } from "./course.schema.js";
import { CourseFileRenderer } from "./course-file.renderer.js";

describe("CourseFileRenderer", () => {
  it("renders a colorful ambient experience for a young learner", () => {
    const plan: CoursePlan = {
      ...basePlan,
      title: "Marco's Dinosaur Coding Quest",
      young_learner_profile: {
        is_child: true,
        name: "Marco",
        age: 8,
        interests: ["dinosaurs", "games"],
      },
    };

    const html = new CourseFileRenderer().render(plan, renderedActivities);

    expect(html).toContain('<body class="young-learner">');
    expect(html).toContain('<div class="young-ambient" aria-hidden="true">');
    expect(html).toContain("Marco&#039;s colorful learning quest");
    expect(html).toContain('<span class="interest-chip">dinosaurs</span>');
    expect(html).toContain('<span class="interest-chip">games</span>');
    expect(html).toContain("@media(prefers-reduced-motion:reduce)");
  });

  it("keeps the standard course theme when no young learner profile exists", () => {
    const html = new CourseFileRenderer().render(basePlan, renderedActivities);

    expect(html).toContain("<body>");
    expect(html).not.toContain('<body class="young-learner">');
    expect(html).not.toContain('<div class="young-ambient" aria-hidden="true">');
    expect(html).not.toContain('<div class="young-welcome">');
  });

  it("drops unsafe persisted resource URLs and nonces its executable script", () => {
    const html = new CourseFileRenderer().render({
      ...basePlan,
      resources: [
        { title: "Unsafe", url: "javascript:alert(1)" },
        { title: "Safe", url: "https://docs.example.com/guide" },
      ],
    }, renderedActivities, "secureNonce_1234567890");

    expect(html).not.toContain("javascript:");
    expect(html).not.toContain("Unsafe");
    expect(html).toContain("https://docs.example.com/guide");
    expect(html).toContain('<script nonce="secureNonce_1234567890">');
    expect(html).toContain("script-src 'nonce-secureNonce_1234567890'");
  });
});

const basePlan: CoursePlan = {
  title: "Loop Fundamentals",
  mission: "Learn how repetition makes programs useful.",
  summary: "Explore loops through a short explanation and a playful challenge.",
  audience_level: "beginner",
  estimated_minutes: 10,
  learning_objectives: ["Recognize a loop", "Use a repeat count"],
  lessons: [
    {
      id: "first-loop",
      title: "Make It Repeat",
      objective: "Use a loop to repeat one action.",
      explanation: "A loop repeats an instruction. It helps us avoid writing the same step again.",
      key_points: ["Choose an action", "Set the repeats", "Run the loop"],
      example: "Make a T-Rex take four stomping steps.",
      misconception: "A loop does not have to run forever.",
      estimated_minutes: 10,
      activity: {
        type: "mini_puzzle",
        learning_goal: "Order the pieces of a counting loop.",
        instruction: "Put the dinosaur steps in the right order.",
      },
    },
  ],
  follow_up_courses: [
    {
      title: "More Loop Practice",
      level: "beginner",
      outcome: "Use loops in new situations.",
      learning_request: "Give me more loop practice.",
    },
    {
      title: "Build a Loop Game",
      level: "beginner",
      outcome: "Create a small game with loops.",
      learning_request: "Help me build a loop game.",
    },
    {
      title: "Meet Functions",
      level: "intermediate",
      outcome: "Group instructions into reusable moves.",
      learning_request: "Teach me beginner functions.",
    },
  ],
  resources: [],
};

const renderedActivities = [
  {
    lessonId: "first-loop",
    document: "<!doctype html><html><body><button>Play</button></body></html>",
  },
];
