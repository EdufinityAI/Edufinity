import type { StructuredLlmClient } from "../llm/index.js";
import type { LessonPlan } from "../teacher/course.schema.js";
import { getTerractiveActivitySchema, type TerractiveActivity } from "./terractive.schema.js";

const terractiveSystemPrompt = `Configure one existing Edufinity mini-game engine using the requested type and exact lesson id. Only supply content for that registered engine; never invent a new game, component, interaction, rule set, or UI. Test the objective directly; use clear feedback, no tricks, and short IDs. Return a complete config object; never JSON-encode config or invent references. Keep every question, option, and explanation concise so the entire JSON object is complete.

Honor these exact engine limits:
- quiz: exactly 3 short questions and at most 4 options per question
- mini_puzzle: 3-5 items with positions covering 1 through the item count
- arrow_matching: 3-4 left items, 3-4 right items, and one valid pair for every left item
- category_sort: 2-3 categories and 4-10 items, all referencing a category
- memory_match: 3-5 pairs
Keep text under 120 characters. If the lesson brief asks for more items than the engine permits, use the maximum permitted and make the displayed instruction state the actual item count.`;

export class TerractiveService {
  constructor(private readonly llm: StructuredLlmClient) {}

  async createActivities(lessons: LessonPlan[]): Promise<TerractiveActivity[]> {
    return Promise.all(lessons.map(async (lesson) => {
      const activity = await this.llm.generate(getTerractiveActivitySchema(lesson.activity.type), {
        system: terractiveSystemPrompt,
        prompt: JSON.stringify({
          id: lesson.id,
          title: lesson.title,
          objective: lesson.objective,
          points: lesson.key_points.slice(0, 3),
          activity: lesson.activity,
        }),
        // Three questions with options, correctness flags, and explanations
        // regularly exceed 800 tokens. Truncation produces invalid JSON and
        // must not turn an otherwise valid follow-up course into a 500.
        maxOutputTokens: lesson.activity.type === "quiz" ? 1_500 : 800,
      });
      if (activity.lesson_id !== lesson.id) {
        throw new Error(`Terractive returned activity for ${activity.lesson_id}; expected ${lesson.id}`);
      }
      if (activity.type !== lesson.activity.type) {
        throw new Error("Terractive returned an activity type different from the Teacher brief");
      }
      return activity;
    }));
  }
}
