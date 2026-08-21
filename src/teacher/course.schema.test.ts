import { describe, expect, it } from "vitest";
import { coursePlanSchema } from "./course.schema.js";

describe("Teacher course schema", () => {
  it("accepts stable uppercase lesson identifiers returned by structured models", () => {
    const result = coursePlanSchema.safeParse({
      title: "Python Loops",
      mission: "Automate a repetitive task.",
      summary: "Learn and practise one loop pattern.",
      audience_level: "beginner",
      preferred_learning_style: "deep",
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
    expect(result.data?.preferred_learning_style).toBe("deep");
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

  it("accepts a detailed misconception paragraph", () => {
    const detailedMisconception = "A".repeat(800);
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
        misconception: detailedMisconception,
        estimated_minutes: 12,
        activity: {
          type: "quiz",
          learning_goal: "Recognize loop structure.",
          instruction: "Answer the questions.",
          expected_outcome: "Identify the correct loop type for a scenario.",
          validation: "Score at least 75%.",
        },
      }],
      follow_up_courses: followUpCourses,
      resources: [],
    });

    expect(result.success).toBe(true);
  });

  it("allows deep-course key points to exceed UI-sized copy limits", () => {
    const detailedKeyPoint = "A".repeat(300);
    const lesson = {
      id: "audio_sync",
      title: "Audio Sync",
      objective: "Synchronize dialogue with video.",
      explanation: "Audio and video are independent layers that must be aligned.",
      key_points: [detailedKeyPoint, "Use waveform peaks as reference points.", "Verify timing frame by frame."],
      example: "Align a clap waveform with the frame where the hands meet.",
      misconception: "Listening once is enough to verify synchronization.",
      estimated_minutes: 15,
      activity: {
        type: "arrow_matching",
        learning_goal: "Match audio peaks to visible events.",
        instruction: "Connect each waveform peak to its matching visual event.",
        expected_outcome: "Every event is synchronized.",
        validation: "All matches are within one frame.",
      },
    };
    const result = coursePlanSchema.safeParse({
      title: "Video Editing",
      mission: "Produce a clean first edit.",
      summary: "Build a complete edit from raw footage.",
      audience_level: "beginner",
      estimated_minutes: 75,
      learning_objectives: ["Synchronize audio and video."],
      lessons: [lesson],
      follow_up_courses: followUpCourses,
      resources: [],
    });

    expect(result.success).toBe(true);
  });

  it("accepts a validated young learner profile", () => {
    const result = coursePlanSchema.safeParse({
      title: "Marco's Dinosaur Coding Quest",
      mission: "Help Marco make a dinosaur move with code.",
      summary: "Use loops to repeat dinosaur steps.",
      audience_level: "beginner",
      estimated_minutes: 10,
      learning_objectives: ["Make a dinosaur repeat three steps."],
      young_learner_profile: {
        is_child: true,
        name: "Marco",
        age: 8,
        interests: ["dinosaurs", "coding games"],
      },
      lessons: [{
        id: "dinosaur-loops",
        title: "Dinosaur Step Loops",
        objective: "Build a three-step dinosaur loop.",
        explanation: "A loop repeats an action. It is like a dinosaur walking with the same step again.",
        key_points: ["Repeat one clear action", "Choose the repeat count", "Stop after the count"],
        example: "Marco repeats a T-Rex step three times.",
        misconception: "Loops do not need to run forever.",
        estimated_minutes: 8,
        activity: {
          type: "mini_puzzle",
          learning_goal: "Order the dinosaur loop steps.",
          instruction: "Put the T-Rex steps in order.",
          expected_outcome: "Order every step correctly.",
          validation: "Complete the sequence without a hint.",
        },
      }],
      follow_up_courses: followUpCourses,
      resources: [],
    });

    expect(result.success).toBe(true);
    expect(result.data?.young_learner_profile).toMatchObject({
      name: "Marco",
      interests: ["dinosaurs", "coding games"],
    });
  });
});

const followUpCourses = [
  { title: "While Loops", level: "beginner", outcome: "Repeat until a condition changes.", learning_request: "Teach me Python while loops." },
  { title: "List Comprehensions", level: "intermediate", outcome: "Transform lists concisely.", learning_request: "Teach me Python list comprehensions." },
  { title: "File Automation", level: "intermediate", outcome: "Automate file processing.", learning_request: "Teach me Python file automation." },
] as const;
