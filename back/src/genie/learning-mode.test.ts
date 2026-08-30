import { describe, expect, it } from "vitest";
import {
  detectLearningMode,
  LEARNING_MODE_QUESTION,
  learningModeOptions,
  learningModeResponse,
} from "./learning-mode.js";

describe("Genie learning modes", () => {
  it("returns the required final question and options", () => {
    expect(learningModeResponse()).toEqual({
      message: LEARNING_MODE_QUESTION,
      options: learningModeOptions,
      ready_to_create_course: false,
    });
    expect(LEARNING_MODE_QUESTION).toContain("`quick`: Short explanations + examples");
    expect(LEARNING_MODE_QUESTION).toContain("`drill`: Practice and quick challenges");
    expect(LEARNING_MODE_QUESTION).toContain("`deep`: Guided deep dive");
    expect(learningModeOptions).toEqual([
      {
        id: "quick",
        label: "Quick",
        value: "quick: Short explanations + examples, everything in one lesson, optional quiz and deeper follow-ups.",
      },
      {
        id: "drill",
        label: "Drill",
        value: "drill: Practice and quick challenges, one or several lessons generated together, with examples and interactive quizzes.",
      },
      {
        id: "deep",
        label: "Deep",
        value: "deep: Guided deep dive, comprehensive and structured, detailed without becoming boring.",
      },
    ]);
  });

  it.each([
    ["quick", "quick"],
    [learningModeOptions[1].value, "drill"],
    [learningModeOptions[2].value, "deep"],
  ] as const)("maps %s to %s mode", (value, expectedMode) => {
    expect(detectLearningMode(value)).toBe(expectedMode);
  });
});
