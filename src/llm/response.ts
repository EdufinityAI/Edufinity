import { z } from "zod";
import type { AiResponse } from "./types.js";

export const aiResponseSchema: z.ZodType<AiResponse> = z.object({
  message: z.string().min(1).max(600),
  options: z.array(z.object({
    id: z.string().regex(/^[a-z0-9_-]{1,50}$/),
    label: z.string().min(1).max(100),
    value: z.string().min(1).max(200),
  })).max(4).default([]),
  ready_to_create_course: z.boolean().default(false),
});
