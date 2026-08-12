import type { StructuredLlmClient } from "../llm.js";
import type { LessonPlan } from "../teacher/course.schema.js";
import { getTerractiveActivitySchema, type TerractiveActivity } from "./terractive.schema.js";

const terractiveSystemPrompt = `Create one compact learning game using requested type and exact id. Test objective directly; clear feedback, no tricks, short IDs. Quiz: exactly 3 short questions, at most 4 options. Text under 120 characters. Return complete config object; never JSON-encode config or invent references.`;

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
        maxOutputTokens: lesson.activity.type === "quiz" ? 800 : 550,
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
