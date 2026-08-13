import type { StructuredLlmClient } from "../llm.js";
import { selectLessonActivities } from "./activity-selector.js";
import { coursePlanSchema, lessonPlanSchema, type CoursePlan } from "./course.schema.js";

export type TeacherRequest = {
  learningRequest: string;
  sourceType: "learning_request" | "learning_path" | "learning_program";
  audienceLevel?: "beginner" | "intermediate" | "advanced";
  lessonCount: number;
  resources: Array<{ title: string; url: string }>;
};

const generatedCoursePlanSchema = coursePlanSchema.omit({ resources: true });
const teacherSystemPrompt = `Create concise learning-only course. Each lesson: one observable win, essential explanation, short example, retrieval practice, feedback. Activity type: quiz for recall, mini_puzzle for sequence, arrow_matching for correspondence, category_sort for classification, memory_match for terms. Vary types across lessons. Add exactly 3 short progressive follow_up_courses. Use supplied resources only; invent no claims, citations, or URLs.`;

export class TeacherService {
  constructor(private readonly llm: StructuredLlmClient) {}

  async createCoursePlan(input: TeacherRequest): Promise<CoursePlan> {
    const requestSchema = generatedCoursePlanSchema.extend({
      lessons: lessonPlanSchema.array().length(input.lessonCount),
    });
    const plan = await this.llm.generate(requestSchema, {
      system: teacherSystemPrompt,
      prompt: JSON.stringify({
        request: input.learningRequest,
        source: input.sourceType,
        level: input.audienceLevel ?? "infer",
        lesson_count: input.lessonCount,
        resources: input.resources,
      }),
      maxOutputTokens: 450 + input.lessonCount * 500,
    });

    return coursePlanSchema.parse({
      ...plan,
      lessons: selectLessonActivities(plan.lessons),
      resources: input.resources,
    });
  }
}
