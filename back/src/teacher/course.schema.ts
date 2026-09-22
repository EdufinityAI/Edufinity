import { z } from "zod";
import { preferredLearningStyleSchema } from "./preferred-learning-style.js";
import { safeExternalUrlSchema } from "../security/url.schema.js";

export const activityTypeSchema = z.enum([
  "quiz",
  "mini_puzzle",
  "arrow_matching",
  "category_sort",
  "memory_match",
]);

export { preferredLearningStyleSchema };

export const youngLearnerProfileSchema = z.object({
  is_child: z.literal(true),
  name: z.string().trim().min(1).max(80).optional(),
  age: z.number().int().min(4).max(18).optional(),
  interests: z.array(z.string().trim().min(1).max(80)).max(8).default([]),
});

export const lessonPlanSchema = z.object({
  id: z.string().regex(/^[A-Za-z0-9_-]{1,50}$/),
  title: z.string().min(1).max(120),
  objective: z.string().min(1).max(240),
  explanation: z.string().min(1).max(2_500),
  key_points: z.array(z.string().min(1).max(500)).min(3).max(5),
  example: z.string().min(1).max(1_500),
  // A detailed misconception can naturally take a short paragraph. Keep a
  // generous safety bound so valid model output is not turned into a 500.
  misconception: z.string().min(1).max(1_200).optional(),
  estimated_minutes: z.number().int().min(5).max(120).optional(),
  activity: z.object({
    type: activityTypeSchema,
    learning_goal: z.string().min(1).max(500),
    // Model-generated instructions can naturally exceed a short UI-sized limit.
    // Keep a safety bound without rejecting an otherwise valid course.
    instruction: z.string().min(1).max(2_000),
    expected_outcome: z.string().min(1).max(1_000).optional(),
    validation: z.string().min(1).max(1_500).optional(),
  }),
});

export const coursePlanSchema = z.object({
  title: z.string().min(1).max(120),
  mission: z.string().min(1).max(300),
  summary: z.string().min(1).max(500),
  audience_level: z.enum(["beginner", "intermediate", "advanced"]),
  preferred_learning_style: preferredLearningStyleSchema.optional(),
  young_learner_profile: youngLearnerProfileSchema.optional(),
  estimated_minutes: z.number().int().min(5).max(240),
  learning_objectives: z.array(z.string().min(1).max(200)).min(1).max(5),
  lessons: z.array(lessonPlanSchema).min(1).max(5),
  follow_up_courses: z.array(z.object({
    title: z.string().min(1).max(120),
    level: z.enum(["beginner", "intermediate", "advanced"]),
    outcome: z.string().min(1).max(240),
    learning_request: z.string().min(3).max(500),
  })).length(3),
  resources: z.array(z.object({
    title: z.string().min(1).max(160),
    url: safeExternalUrlSchema,
  })).max(8).default([]),
});

export type ActivityType = z.infer<typeof activityTypeSchema>;
export type PreferredLearningStyle = z.infer<typeof preferredLearningStyleSchema>;
export type LessonPlan = z.infer<typeof lessonPlanSchema>;
export type CoursePlan = z.infer<typeof coursePlanSchema>;
