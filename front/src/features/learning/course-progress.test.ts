import { describe, expect, it } from "vitest";
import { courseCompletionPercentage } from "@/features/learning/course-progress";

describe("courseCompletionPercentage", () => {
  it("uses completed lessons rather than generated lessons", () => {
    expect(courseCompletionPercentage(0, 4)).toBe(0);
    expect(courseCompletionPercentage(1, 4)).toBe(25);
    expect(courseCompletionPercentage(4, 4)).toBe(100);
  });

  it("keeps invalid or stale completion counts within valid bounds", () => {
    expect(courseCompletionPercentage(-1, 4)).toBe(0);
    expect(courseCompletionPercentage(7, 4)).toBe(100);
    expect(courseCompletionPercentage(1, 0)).toBe(0);
  });
});
