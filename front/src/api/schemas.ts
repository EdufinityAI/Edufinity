import { z } from "zod";

export const healthResponseSchema = z.object({
  status: z.enum(["ok", "error"]),
  database: z.string(),
  responseTimeMs: z.number().optional(),
  message: z.string().optional(),
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;

export const discussionSchema = z.object({
  id: z.string(),
  userId: z.string(),
  title: z.string().nullable(),
  learningGoal: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const discussionOptionSchema = z.object({
  id: z.string(),
  label: z.string(),
  value: z.string(),
});

export const aiResponseSchema = z.object({
  message_id: z.string(),
  message: z.string(),
  options: z.array(discussionOptionSchema).default([]),
  created_at: z.string(),
});

const lessonSchema = z.object({
  id: z.string(),
  title: z.string(),
  objective: z.string(),
  explanation: z.string(),
  key_points: z.array(z.string()),
  example: z.string(),
  misconception: z.string().optional(),
  estimated_minutes: z.number().optional(),
  activity: z.object({
    type: z.string(),
    learning_goal: z.string(),
    instruction: z.string(),
    expected_outcome: z.string().optional(),
    validation: z.string().optional(),
  }),
});

export const courseSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  source_type: z.string(),
  title: z.string(),
  status: z.string(),
  document: z.object({
    schemaVersion: z.number(),
    plan: z.object({
      title: z.string(),
      mission: z.string(),
      summary: z.string(),
      audience_level: z.enum(["beginner", "intermediate", "advanced"]),
      preferred_learning_style: z.string().optional(),
      estimated_minutes: z.number(),
      learning_objectives: z.array(z.string()),
      lessons: z.array(lessonSchema),
      follow_up_courses: z.array(z.object({
        title: z.string(),
        level: z.string(),
        outcome: z.string(),
        learning_request: z.string(),
      })),
      resources: z.array(z.object({ title: z.string(), url: z.string() })),
    }),
    activities: z.array(z.object({
      lesson_id: z.string(),
      type: z.string(),
      config: z.unknown(),
    })),
    completedLessonIds: z.array(z.string()).default([]),
  }),
  progress: z.object({
    generated_lessons: z.number(),
    completed_lessons: z.number(),
    total_lessons: z.number(),
    next_lesson_available: z.boolean(),
    follow_up_available: z.boolean(),
  }),
  created_at: z.string(),
  updated_at: z.string(),
});

export const courseFileSchema = z.object({
  name: z.string(),
  mime_type: z.string(),
  url: z.string(),
});

export const courseSummarySchema = z.object({
  id: z.string(),
  title: z.string(),
  source_type: z.string(),
  status: z.string(),
  audience_level: z.enum(["beginner", "intermediate", "advanced"]),
  estimated_minutes: z.number(),
  progress: z.object({
    generated_lessons: z.number(),
    completed_lessons: z.number(),
    total_lessons: z.number(),
    next_lesson_available: z.boolean(),
    follow_up_available: z.boolean(),
  }),
  created_at: z.string(),
  updated_at: z.string(),
});

export const coursesResponseSchema = z.object({ courses: z.array(courseSummarySchema) });
export const courseResponseSchema = z.object({ course: courseSchema });

export const activityDocumentResponseSchema = z.object({ document: z.string().min(1) });

export const startDiscussionResponseSchema = z.object({
  discussion: discussionSchema,
  ai_response: aiResponseSchema,
});

export const replyResponseSchema = z.object({
  discussion_id: z.string(),
  ai_response: aiResponseSchema,
  course: courseSchema.optional(),
  file: courseFileSchema.optional(),
});

export const discussionsResponseSchema = z.object({
  discussions: z.array(discussionSchema),
  next_cursor: z.string().nullable(),
});

export const nextLessonResponseSchema = z.object({
  course: courseSchema,
  file: courseFileSchema,
}).passthrough();

export const explicationSchema = z.object({
  selected_text: z.string(),
  explanation: z.string(),
  analogy: z.string().optional(),
  check_question: z.string().optional(),
});

export const explicationResponseSchema = z.object({
  explication: explicationSchema,
});

export type Discussion = z.infer<typeof discussionSchema>;
export type DiscussionOption = z.infer<typeof discussionOptionSchema>;
export type AiResponse = z.infer<typeof aiResponseSchema>;
export type Course = z.infer<typeof courseSchema>;
export type CourseSummary = z.infer<typeof courseSummarySchema>;
export type CourseFile = z.infer<typeof courseFileSchema>;
export type StartDiscussionResponse = z.infer<typeof startDiscussionResponseSchema>;
export type ReplyResponse = z.infer<typeof replyResponseSchema>;
export type Explication = z.infer<typeof explicationSchema>;
