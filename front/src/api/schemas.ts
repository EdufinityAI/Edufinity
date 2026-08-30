import { z } from "zod";

export const healthResponseSchema = z.object({
  status: z.enum(["ok", "error"]),
  database: z.string(),
  responseTimeMs: z.number().optional(),
  message: z.string().optional(),
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;
