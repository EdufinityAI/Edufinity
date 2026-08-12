import { z } from "zod";
import type { CoursePlan } from "../teacher/course.schema.js";
import type { TerractiveActivity } from "../terractive/terractive.schema.js";

const userId = z.string().min(1).max(128);
const httpUrl = z.string().url().refine((value) => {
  const protocol = new URL(value).protocol;
  return protocol === "http:" || protocol === "https:";
}, "Only HTTP and HTTPS resources are supported");

export const createCourseRequestSchema = z.object({
  user_id: userId,
  learning_request: z.string().trim().min(3).max(12_000),
  source_type: z.enum(["learning_request", "learning_path", "learning_program"]).default("learning_request"),
  audience_level: z.enum(["beginner", "intermediate", "advanced"]).optional(),
  lesson_count: z.coerce.number().int().min(1).max(5).default(1),
  resources: z.array(z.object({
    title: z.string().min(1).max(160),
    url: httpUrl,
  })).max(8).default([]),
});

export const courseParamsSchema = z.object({
  courseId: z.string().uuid(),
});

export const courseQuerySchema = z.object({ user_id: userId });

export type CreateCourseRequest = z.infer<typeof createCourseRequestSchema>;

export type CourseDocument = {
  schemaVersion: 1;
  plan: CoursePlan;
  activities: TerractiveActivity[];
};
