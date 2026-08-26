import { describe, expect, it } from "vitest";
import {
  fixedLessonCountForLearningStyle,
  preferredLearningStyleSchema,
} from "./preferred-learning-style.js";

describe("preferred learning style", () => {
  it.each(["quick", "drill", "deep"] as const)("accepts the %s style", (style) => {
    expect(preferredLearningStyleSchema.parse(style)).toBe(style);
  });

  it("fixes only quick to one lesson and leaves drill and deep for AI planning", () => {
    expect(fixedLessonCountForLearningStyle("quick")).toBe(1);
    expect(fixedLessonCountForLearningStyle("drill")).toBeUndefined();
    expect(fixedLessonCountForLearningStyle("deep")).toBeUndefined();
  });

  it("rejects the previous presentation-style values", () => {
    expect(preferredLearningStyleSchema.safeParse("visual").success).toBe(false);
    expect(preferredLearningStyleSchema.safeParse("kinesthetic").success).toBe(false);
  });
});
