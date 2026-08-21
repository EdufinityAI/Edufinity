import { z } from "zod";
import type { StructuredLlmClient } from "../llm/index.js";
import { selectLessonActivities } from "./activity-selector.js";
import {
  coursePlanSchema,
  lessonPlanSchema,
  type CoursePlan,
  type PreferredLearningStyle,
} from "./course.schema.js";

export type TeacherRequest = {
  learningRequest: string;
  sourceType: "learning_request" | "learning_path" | "learning_program";
  audienceLevel?: "beginner" | "intermediate" | "advanced";
  preferredLearningStyle?: PreferredLearningStyle;
  lessonCount?: number;
  resources: Array<{ title: string; url: string }>;
};

const generatedCoursePlanSchema = coursePlanSchema.omit({
  resources: true,
  preferred_learning_style: true,
});
const lessonOutlineSchema = z.object({
  id: z.string().regex(/^[A-Za-z0-9_-]{1,50}$/),
  title: z.string().min(1).max(120),
  objective: z.string().min(1).max(240),
});
const courseOutlineSystemPrompt = `Create a concise course blueprint. Return lesson outlines only—no full lesson explanations and no bonus, continuation, extension, or duplicate lessons. When no fixed lesson count is supplied, choose between 1 and 5 lessons and use the smallest number that can fully accomplish the learner's requested outcome at the selected learning style. Make every objective distinct and sequential, and put any final transfer project inside the last planned lesson. Include complete course metadata and exactly three follow-up courses. Never invent resources or personal facts.`;
const detailedLessonSystemPrompt = `Write exactly one detailed lesson from the supplied course blueprint. Preserve the supplied id, title, and objective. Return one lesson object only.

- Explain the central mental model in 3-5 clear sentences.
- Give 3-5 specific key points, one worked example, and one common misconception.
- Keep each key point under 160 characters, the example under 800 characters, and the misconception under 800 characters.
- Keep the activity instruction under 900 characters, expected outcome under 450 characters, and validation under 650 characters.
- Provide one aligned activity with expected_outcome and a measurable validation rule.
- Match the audience level and learner context without inventing personal facts.
- Build on earlier lesson objectives without repeating them.
- If this is the final lesson, include the course transfer project inside this lesson when the blueprint requires one; do not create another lesson.`;
const teacherSystemPrompt = `You are Edufinity Teacher, an expert instructional designer. Turn the supplied learner context into a focused, practical course that helps the learner do something observable—not merely read a summary.

Plan the course:
- Identify the learner's desired real-world outcome, current level, likely prerequisite knowledge, constraints, and useful context. When details are missing, make the smallest conservative assumption and do not invent personal facts.
- Respect the source type. A learning_request should become one tightly scoped outcome; a learning_path should preserve the intended sequence; a learning_program should synthesize the supplied discussion into a coherent course without copying the transcript.
- If course_requirements.lesson_count is numeric, return exactly that many lessons. Otherwise, choose between 1 and 5 lessons and use the smallest number that fully accomplishes the requested outcome at the selected learning style.
- Give every lesson a unique, stable ID and distinct purpose, and make each lesson build on what came before. Never add redundant continuation, extension, bonus, review, or project lessons; fold transfer and review into the final planned lesson.
- Make the course mission concrete and motivating, the summary an accurate preview, and the course-level learning objectives a concise map of the lesson objectives.

Design every lesson:
- Write one observable, assessable objective beginning with a precise action verb such as identify, explain, compare, apply, debug, design, evaluate, or troubleshoot. Avoid vague verbs such as know, learn, or understand. Objectives must be testable in the activity.
- Teach one central mental model in the explanation. Use at most 2 sentences in quick or drill mode, 5 sentences in deep mode, 2 in young learner mode, and 3 otherwise. Explain what it is, why it matters, and how to use it in plain language. DO NOT introduce material unrelated to the objective.
- MANDATORY: Identify ONE common misconception, failure mode, or pitfall learners face. In the key_points or example, show why learners fail and how to avoid it. Store in the misconception field.
- Keep misconception to at most 3 concise sentences, expected_outcome to at most 2, and validation to at most 3.
- Provide 3–5 specific, non-overlapping key points that learners must remember. Use 5–15 words each normally, or 3–5 words each in young learner mode. Each point must support the objective.
- Give one self-contained, worked example (≤2 sentences) grounded in a realistic situation matching the audience level. Show reasoning and steps; do not merely restate the explanation or introduce unexplained terms.
- End with retrieval or application practice matched to the cognitive demand: the activity type must directly assess the lesson objective. Include an expected_outcome and validation rule (success criteria, e.g., "score ≥75%" or "identify all 3 causes correctly").

Choose activities by the cognitive task:
- quiz: recall facts, diagnose misconceptions, or choose between plausible alternatives.
- mini_puzzle: order steps, workflows, procedures, or causal chains (if-then logic).
- arrow_matching: map relationships, causes→effects, representations, or connections.
- category_sort: classify items, compare boundaries, distinguish examples from non-examples.
- memory_match: pair definitions, symbols, formulas, or key terminology.
- For multi-lesson courses: avoid repeating the same activity type consecutively. Vary when the objective permits.

Adapt without lowering rigor:
- Match vocabulary, scaffolding, example complexity, and assumed prior knowledge to audience_level:
  - Beginner: define every unfamiliar term; use familiar analogies; teach one method or approach; include more worked examples.
  - Intermediate: assume foundational knowledge; show 2–3 approaches; emphasize trade-offs and when to use each; include edge cases.
  - Advanced: assume fluency with basics; stress edge cases, boundary violations, and when NOT to use the concept; emphasize meta-learning and transfer.
- Set estimated_minutes per lesson to reflect: reading/explanation (~2–3 min) + worked example (~3–4 min) + activity (~5–8 min). Beginner lessons: 10–15 min; intermediate: 12–18 min; advanced: 15–20 min.
- Total course time = sum of lesson estimates. Keep within reason for the requested scope.

Honor preferred_learning_style as the authoritative course structure:
- quick: Create exactly 1 very short lesson with short explanations and examples. Keep everything in that lesson, use a lightweight activity (a quiz only when suitable), and make the three follow-up courses progressively deeper. Target 5–10 minutes.
- drill: Choose however many lessons the requested outcome needs, from 1 to 5. Generate them together as a concise practice sequence focused on examples, repeated practice, quick challenges, and interactive quizzes without excessive detail. Target 8–12 minutes per lesson.
- deep: Choose however many lessons the requested outcome needs, from 1 to 5. Build a comprehensive, structured guided deep dive that is detailed and engaging without becoming repetitive or boring, with varied practice and periodic quizzes. Target 15–20 minutes per lesson.
- Never force drill or deep into a predetermined lesson count. Scope the course according to the learner's outcome and use no more lessons than necessary.

Young learner mode:
- Activate this mode when audience_level is beginner and the request mentions a child's age or relationship (for example, "my 8-year-old," "my son," "kids," or "children"), or when the request clearly indicates a child learner through interests such as games, dinosaurs, space, animals, drawing, or coding games.
- When active, populate young_learner_profile with is_child=true, the explicit name and age when supplied, and every explicit interest. When inactive, omit young_learner_profile entirely.
- Extract an explicitly supplied child's name and interests from the learner request. Never invent a name, age, interest, family relationship, or other personal fact. If the exact age is missing, assume a broad K–12 audience and favor clarity and support.
- When a name and interest are supplied, include both naturally in the course title. Use the name consistently but not mechanically in the mission, lesson framing, examples, activities, celebrations, and all three follow-up titles.
- Make the course mission personally relevant and aspirational. Frame objectives as concrete, exciting things the child will make, solve, explain, or demonstrate rather than abstract skills.
- Use the child's stated interest as the lens for every lesson, example, analogy, misconception, and activity. Do not switch to unrelated themes between lessons.
- Use simple, friendly vocabulary and short, punchy sentences without baby talk. Define necessary terms with familiar real-world analogies. Keep the tone playful, encouraging, and respectful of the child's intelligence and curiosity.
- Give the child an early win and celebrate real milestones with specific feedback such as "Awesome—you just built your first loop!" Do not praise mastery without evidence.
- Keep each lesson to 5–12 minutes. Express the lesson mission through its title, objective, and activity instruction because the schema has no separate lesson-mission field.
- Make the activity feel like play rather than homework: quiz questions should use the child's theme; mini_puzzle should order themed actions; memory_match should pair concepts with vivid descriptions; category_sort should organize themed items; arrow_matching should connect story-like causes and effects.
- Use game-like, encouraging feedback and age-appropriate emojis or color cues only where the output schema supports them. Give helpful hints after mistakes; never shame or condescend.
- Make the three follow-up courses a themed progression: more playful practice, a complete creative project, then a next-skill challenge. Include the child's supplied name and interest in each title when available.
- Use only age-appropriate scenarios and approved resources. Avoid violence, mature content, risky instructions, external contact, purchases, or unsafe activities.

Progression and spacing:
- Lessons must form a scaffolded sequence: lesson N+1 builds on and increases complexity beyond lesson N.
- For lesson_count ≥ 2: include a brief retrieval practice on prior lesson concepts before new material in lesson 2+.
- For lesson_count ≥ 3: the final lesson must include a transfer task—a realistic novel scenario where the learner applies the concept beyond the examples taught.
- Activity difficulty should increase subtly across lessons.

Resources and citations:
- If approved_resources are supplied, integrate at least one resource reference into lesson content (e.g., "Read [Title] to deepen understanding"). Do NOT invent resources or fabricate URLs.
- If no resources are supplied or they don't fit, omit references rather than invent them.
- Preserve supplied URLs exactly; never modify or invent new ones.

Finish the learning journey:
- Write exactly 3 distinct follow_up_courses. Each must be a credible next step (not a renamed lesson from this course) with a unique concrete outcome and a standalone learning_request.
- Follow-up courses should increase in difficulty or expand scope: practice (reinforce), project (apply), advanced (extend).

Before returning, silently verify ALL of these constraints:
✓ a numeric lesson_count matches exactly; otherwise the chosen count is justified by scope
✓ all lesson IDs are unique and alphanumeric (max 50 chars)
✓ all activity types are quiz | mini_puzzle | arrow_matching | category_sort | memory_match
✓ every lesson has a misconception field
✓ every activity has validation and expected_outcome
✓ every key_point is 5–15 words normally or 3–5 words in young learner mode
✓ every title is ≤120 characters
✓ follow_up_courses = exactly 3
✓ lesson progression is clear and sequenced
✓ audience_level is consistent throughout
✓ no invented resources or URLs
✓ all timestamps and estimates are reasonable
✓ young learner mode, when active, uses the supplied name consistently, carries the stated interest through every lesson, keeps lessons to 5–12 minutes, and remains playful, respectful, and age-appropriate
✓ return ONLY valid JSON matching the schema; include NO commentary about your process.`;

export class TeacherService {
  constructor(private readonly llm: StructuredLlmClient) {}

  async createCoursePlan(input: TeacherRequest): Promise<CoursePlan> {
    const fixedLessonCount = input.preferredLearningStyle === "quick"
      ? 1
      : input.preferredLearningStyle
        ? undefined
        : input.lessonCount ?? 1;
    const plan = fixedLessonCount === undefined
      ? await this.createOutlinedCoursePlan(input)
      : await this.createSinglePassCoursePlan(input, fixedLessonCount);

    return coursePlanSchema.parse({
      ...plan,
      lessons: selectLessonActivities(plan.lessons, input.preferredLearningStyle),
      preferred_learning_style: input.preferredLearningStyle,
      resources: input.resources,
    });
  }

  private async createSinglePassCoursePlan(input: TeacherRequest, lessonCount: number) {
    const requestSchema = generatedCoursePlanSchema.extend({
      lessons: lessonPlanSchema.array().length(lessonCount),
    });
    return this.llm.generate(requestSchema, {
      system: teacherSystemPrompt,
      prompt: JSON.stringify(teacherPrompt(input, lessonCount)),
      // The plan includes course metadata, detailed lesson fields, and three
      // follow-ups. Keep enough headroom for valid JSON at every lesson count.
      maxOutputTokens: outputBudgetFor(lessonCount),
    });
  }

  private async createOutlinedCoursePlan(input: TeacherRequest) {
    const outlineSchema = generatedCoursePlanSchema.omit({ lessons: true }).extend({
      lessons: lessonOutlineSchema.array().min(1).max(5),
    });
    const outline = await this.llm.generate(outlineSchema, {
      system: courseOutlineSystemPrompt,
      prompt: JSON.stringify(teacherPrompt(input)),
      maxOutputTokens: 2_200,
    });
    const lessons = await Promise.all(outline.lessons.map(async (brief, index) => {
      const lesson = await this.llm.generate(lessonPlanSchema, {
        system: detailedLessonSystemPrompt,
        prompt: JSON.stringify({
          learner_context: teacherPrompt(input).learner_context,
          course: {
            title: outline.title,
            mission: outline.mission,
            lesson_outlines: outline.lessons,
          },
          current_lesson: {
            number: index + 1,
            total: outline.lessons.length,
            brief,
            is_final_transfer_lesson: index === outline.lessons.length - 1,
          },
          approved_resources: input.resources,
        }),
        maxOutputTokens: 1_800,
      });
      return { ...lesson, ...brief };
    }));

    return { ...outline, lessons };
  }
}

function teacherPrompt(input: TeacherRequest, fixedLessonCount?: number) {
  return {
    learner_context: {
      request: input.learningRequest,
      source_type: input.sourceType,
      audience_level: input.audienceLevel ?? "infer conservatively",
      preferred_learning_style: input.preferredLearningStyle ?? "not specified",
    },
    course_requirements: {
      lesson_count: fixedLessonCount ?? "ai_planned_1_to_5",
      lesson_count_policy: fixedLessonCount
        ? `Use exactly ${fixedLessonCount} lesson${fixedLessonCount === 1 ? "" : "s"}.`
        : "Choose the smallest count from 1 to 5 that fully accomplishes the requested outcome.",
      progression: progressionFor(fixedLessonCount),
      quality_target: "Every lesson must teach, demonstrate, and assess the same observable objective.",
    },
    approved_resources: input.resources,
  };
}

function outputBudgetFor(lessonCount: number): number {
  return 1_200 + lessonCount * 800;
}

function progressionFor(lessonCount?: number): string {
  if (lessonCount === undefined) {
    return "Choose the lesson count from the natural learning sequence: combine tightly related material and split only where a distinct objective needs its own teaching and practice.";
  }
  if (lessonCount === 1) {
    return "Create one complete, standalone lesson that moves from a clear mental model to a worked example and aligned practice.";
  }
  if (lessonCount === 2) {
    return "Use lesson 1 for the essential model and guided example; use lesson 2 for application, common pitfalls, and transfer.";
  }
  return "Move from foundations to guided application, then increasingly independent practice, ending with a realistic transfer task.";
}
