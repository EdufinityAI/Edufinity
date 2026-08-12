import { z } from "zod";

const userId = z.string().min(1).max(128);
const message = z.string().trim().min(1).max(4_000);

export const startDiscussionSchema = z.object({
  user_id: userId,
  message,
});

export const replyToDiscussionSchema = z.object({
  user_id: userId,
  message,
  option_id: z.never().optional(),
}).or(z.object({
  user_id: userId,
  option_id: z.string().min(1).max(50),
  message: z.never().optional(),
}));

export const discussionParamsSchema = z.object({
  discussionId: z.string().uuid(),
});

export const listDiscussionsSchema = z.object({
  user_id: userId,
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.string().datetime({ offset: true }).optional(),
});
