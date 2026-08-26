import { z } from "zod";

const id = z.string().min(1).max(60);
const text = z.string().min(1).max(240);
const scoreSettings = {
  passingScore: z.number().min(0).max(1).default(0.7),
  allowRetry: z.boolean().default(true),
};

const quizOptionSchema = z.object({
  id,
  text,
  correct: z.boolean().default(false),
});

const choiceQuestionSchema = z.object({
  id,
  type: z.enum(["single", "multiple", "boolean"]),
  prompt: text,
  options: z.array(quizOptionSchema).min(2).max(4),
  explanation: text,
  points: z.number().positive().default(1),
}).superRefine((question, context) => {
  const correctCount = question.options.filter(({ correct }) => correct).length;
  if (question.type === "multiple" ? correctCount < 1 : correctCount !== 1) {
    context.addIssue({
      code: "custom",
      message: question.type === "multiple" ? "At least one answer must be correct" : "Exactly one answer must be correct",
      path: ["options"],
    });
  }
  if (question.type === "boolean" && question.options.length !== 2) {
    context.addIssue({ code: "custom", message: "Boolean questions require two options", path: ["options"] });
  }
});

const textQuestionSchema = z.object({
  id,
  type: z.literal("text"),
  prompt: text,
  accepted: z.array(text).min(1).max(3),
  explanation: text,
  points: z.number().positive().default(1),
});

export const quizConfigSchema = z.object({
  title: text,
  subtitle: text.optional(),
  settings: z.object({
    feedback: z.enum(["after-each", "at-end"]).default("after-each"),
    ...scoreSettings,
    showExplanations: z.boolean().default(true),
  }).default({ feedback: "after-each", passingScore: 0.7, allowRetry: true, showExplanations: true }),
  questions: z.array(z.union([choiceQuestionSchema, textQuestionSchema])).min(2).max(3),
});

export const miniPuzzleConfigSchema = z.object({
  title: text,
  subtitle: text.optional(),
  instruction: text,
  settings: z.object({ ...scoreSettings, shuffle: z.boolean().default(true) }).default({ passingScore: 0.7, allowRetry: true, shuffle: true }),
  items: z.array(z.object({ id, text, position: z.number().int().positive() })).min(3).max(5),
}).superRefine((config, context) => {
  const positions = [...config.items.map(({ position }) => position)].sort((a, b) => a - b);
  if (positions.some((position, index) => position !== index + 1)) {
    context.addIssue({ code: "custom", message: "Positions must cover 1 through the number of items", path: ["items"] });
  }
});

const nodeSchema = z.object({ id, text });

export const arrowMatchingConfigSchema = z.object({
  title: text,
  subtitle: text.optional(),
  instruction: text,
  settings: z.object({ ...scoreSettings, shuffleRight: z.boolean().default(true) }).default({ passingScore: 0.7, allowRetry: true, shuffleRight: true }),
  left: z.array(nodeSchema).min(3).max(4),
  right: z.array(nodeSchema).min(3).max(4),
  pairs: z.array(z.object({ left: id, right: id })).min(3).max(4),
}).superRefine((config, context) => {
  const leftIds = new Set(config.left.map(({ id }) => id));
  const rightIds = new Set(config.right.map(({ id }) => id));
  const pairedLeftIds = config.pairs.map((pair) => pair.left);
  if (config.pairs.some((pair) => !leftIds.has(pair.left) || !rightIds.has(pair.right)) || new Set(pairedLeftIds).size !== config.left.length) {
    context.addIssue({ code: "custom", message: "Pairs must reference every left item and valid right items", path: ["pairs"] });
  }
});

export const categorySortConfigSchema = z.object({
  title: text,
  subtitle: text.optional(),
  instruction: text,
  settings: z.object({ ...scoreSettings, shuffleItems: z.boolean().default(true) }).default({ passingScore: 0.7, allowRetry: true, shuffleItems: true }),
  categories: z.array(nodeSchema).min(2).max(3),
  // Deep lessons can benefit from a larger classification set, and the
  // renderer lays these items out dynamically.
  items: z.array(z.object({ id, text, category: id })).min(4).max(10),
}).superRefine((config, context) => {
  const categoryIds = new Set(config.categories.map(({ id }) => id));
  if (config.items.some((item) => !categoryIds.has(item.category))) {
    context.addIssue({ code: "custom", message: "Every item must reference an existing category", path: ["items"] });
  }
});

export const memoryMatchConfigSchema = z.object({
  title: text,
  subtitle: text.optional(),
  instruction: text,
  settings: z.object({ allowRetry: z.boolean().default(true), shuffleCards: z.boolean().default(true) }).default({ allowRetry: true, shuffleCards: true }),
  pairs: z.array(z.object({ id, a: text, b: text })).min(3).max(5),
});

function decodeJsonConfig(value: unknown): unknown {
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  const candidates = [trimmed];
  if (!trimmed.startsWith("{")) {
    candidates.push(`{${trimmed}`);
    candidates.push(`{"${trimmed}`);
  }
  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate);
    } catch {
      // Try the next narrowly scoped provider-format repair.
    }
  }
  return value;
}

const activitySchemas = {
  quiz: z.object({ lesson_id: id, type: z.literal("quiz"), config: z.preprocess(decodeJsonConfig, quizConfigSchema) }),
  mini_puzzle: z.object({ lesson_id: id, type: z.literal("mini_puzzle"), config: z.preprocess(decodeJsonConfig, miniPuzzleConfigSchema) }),
  arrow_matching: z.object({ lesson_id: id, type: z.literal("arrow_matching"), config: z.preprocess(decodeJsonConfig, arrowMatchingConfigSchema) }),
  category_sort: z.object({ lesson_id: id, type: z.literal("category_sort"), config: z.preprocess(decodeJsonConfig, categorySortConfigSchema) }),
  memory_match: z.object({ lesson_id: id, type: z.literal("memory_match"), config: z.preprocess(decodeJsonConfig, memoryMatchConfigSchema) }),
};

export const terractiveActivitySchema = z.discriminatedUnion("type", [
  activitySchemas.quiz,
  activitySchemas.mini_puzzle,
  activitySchemas.arrow_matching,
  activitySchemas.category_sort,
  activitySchemas.memory_match,
]);

export const terractiveBundleSchema = z.object({
  activities: z.array(terractiveActivitySchema).min(1).max(5),
});

export type TerractiveActivity = z.infer<typeof terractiveActivitySchema>;
export type TerractiveBundle = z.infer<typeof terractiveBundleSchema>;

export function getTerractiveActivitySchema(type: TerractiveActivity["type"]): z.ZodType<TerractiveActivity> {
  return activitySchemas[type] as z.ZodType<TerractiveActivity>;
}
