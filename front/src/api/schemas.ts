import { z } from "zod";

export const learningOptionSchema = z.object({
  id: z.string(),
  label: z.string(),
  value: z.string(),
});

export const aiResponseSchema = z.object({
  message_id: z.string(),
  message: z.string(),
  options: z.array(learningOptionSchema).default([]),
  created_at: z.string(),
});

export const discussionSchema = z.object({
  id: z.string(),
  userId: z.string(),
  title: z.string().nullable(),
  learningGoal: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const courseSchema = z.object({
  id: z.string(),
  title: z.string(),
  status: z.string(),
  progress: z.object({
    generated_lessons: z.number(),
    total_lessons: z.number(),
    next_lesson_available: z.boolean(),
    follow_up_available: z.boolean(),
  }),
}).passthrough();

export const courseFileSchema = z.object({
  name: z.string(),
  mime_type: z.string(),
  url: z.string(),
});

export const startDiscussionResponseSchema = z.object({
  discussion: discussionSchema,
  ai_response: aiResponseSchema,
});

export const replyToDiscussionResponseSchema = z.object({
  discussion_id: z.string(),
  ai_response: aiResponseSchema,
  course: courseSchema.optional(),
  file: courseFileSchema.optional(),
});

export const healthResponseSchema = z.object({
  status: z.enum(["ok", "error"]),
  database: z.string(),
  responseTimeMs: z.number().optional(),
  message: z.string().optional(),
});

export type LearningOption = z.infer<typeof learningOptionSchema>;
export type AiResponse = z.infer<typeof aiResponseSchema>;
export type Discussion = z.infer<typeof discussionSchema>;
export type Course = z.infer<typeof courseSchema>;
export type CourseFile = z.infer<typeof courseFileSchema>;
export type StartDiscussionResponse = z.infer<typeof startDiscussionResponseSchema>;
export type ReplyToDiscussionResponse = z.infer<typeof replyToDiscussionResponseSchema>;
export type HealthResponse = z.infer<typeof healthResponseSchema>;
