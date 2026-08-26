import type { AiResponse } from "../llm/index.js";
import type { PreferredLearningStyle } from "../teacher/preferred-learning-style.js";

export const LEARNING_MODE_QUESTION = `# **How do you like to learn?**

- \`quick\`: Short explanations + examples, everything in one lesson, optional quiz and deeper follow-ups.
- \`drill\`: Practice and quick challenges, one or several lessons generated together, with examples and interactive quizzes.
- \`deep\`: Guided deep dive, comprehensive and structured, detailed without becoming boring.`;

export const learningModeOptions = [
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
] as const satisfies AiResponse["options"];

export type LearningMode = PreferredLearningStyle;

export function learningModeResponse(): AiResponse {
  return {
    message: LEARNING_MODE_QUESTION,
    options: [...learningModeOptions],
    ready_to_create_course: false,
  };
}

export function detectLearningMode(value: string | undefined): LearningMode | null {
  if (!value) return null;
  const normalized = value.trim().toLowerCase();
  return learningModeOptions.find(({ id }) => (
    normalized === id || normalized.startsWith(`${id}:`)
  ))?.id ?? null;
}

export function isLearningModeOptionId(value: string | undefined): value is LearningMode {
  return learningModeOptions.some(({ id }) => id === value);
}

export function isLearningModePrompt(options: AiResponse["options"]): boolean {
  return learningModeOptions.every(({ id }) => options.some((option) => option.id === id));
}
