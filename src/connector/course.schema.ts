import { z } from "zod";
import { preferredLearningStyleSchema, type CoursePlan } from "../teacher/course.schema.js";
import type { TerractiveActivity } from "../terractive/terractive.schema.js";

const userId = z.string().min(1).max(128);
const httpUrl = z.url().refine((value) => {
  const protocol = new URL(value).protocol;
  return protocol === "http:" || protocol === "https:";
}, "Only HTTP and HTTPS resources are supported");

export const createCourseRequestSchema = z.object({
  user_id: userId,
  learning_request: z.string().trim().min(3).max(12_000),
  source_type: z.enum(["learning_request", "learning_path", "learning_program"]).default("learning_request"),
  audience_level: z.enum(["beginner", "intermediate", "advanced"]).optional(),
  preferred_learning_style: preferredLearningStyleSchema.optional(),
  lesson_count: z.coerce.number().int().min(1).max(5).default(1),
  resources: z.array(z.object({
    title: z.string().min(1).max(160),
    url: httpUrl,
  })).max(8).default([]),
});

export const courseParamsSchema = z.object({
  courseId: z.uuid(),
});

export const courseQuerySchema = z.object({ user_id: userId });

export const nextLessonRequestSchema = z.object({
  user_id: userId,
  follow_up_index: z.coerce.number().int().min(1).max(3).optional(),
});

export const explicateSelectionRequestSchema = z.object({
  user_id: userId,
  selected_text: z.string().trim().min(1).max(1_000),
  lesson_id: z.string().trim().min(1).max(120).optional(),
});

export type CreateCourseRequest = z.infer<typeof createCourseRequestSchema>;

export type CourseDocument = {
  schemaVersion: 1;
  plan: CoursePlan;
  activities: TerractiveActivity[];
};
