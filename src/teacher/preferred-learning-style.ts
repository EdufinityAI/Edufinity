import { z } from "zod";

export const preferredLearningStyleSchema = z.enum(["quick", "drill", "deep"]);

export type PreferredLearningStyle = z.infer<typeof preferredLearningStyleSchema>;

export function fixedLessonCountForLearningStyle(
  style: PreferredLearningStyle | null | undefined,
): number | undefined {
  return style === "quick" ? 1 : undefined;
}
