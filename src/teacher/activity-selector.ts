import type { ActivityType, LessonPlan } from "./course.schema.js";
import type { PreferredLearningStyle } from "./preferred-learning-style.js";

const activityTypes: ActivityType[] = [
  "quiz",
  "mini_puzzle",
  "arrow_matching",
  "category_sort",
  "memory_match",
];

const signals: Record<ActivityType, RegExp> = {
  quiz: /\b(recall|check|question|choose|verify|test|recognize)\w*\b/gi,
  mini_puzzle: /\b(sequence|order|step|workflow|process|procedure|algorithm|lifecycle|before|after)\w*\b/gi,
  arrow_matching: /\b(match|connect|relationship|correspond|associate|map|pair)\w*\b/gi,
  category_sort: /\b(classif|categor|group|distinguish|type|sort)\w*\b/gi,
  memory_match: /\b(term|vocab|definition|concept|syntax|meaning|formula)\w*\b/gi,
};

export function selectLessonActivities(
  lessons: LessonPlan[],
  preferredLearningStyle?: PreferredLearningStyle,
): LessonPlan[] {
  const used = new Set<ActivityType>();

  return lessons.map((lesson, index) => {
    const rankedTypes = rankTypes(lesson);
    const requiresDeepQuiz = preferredLearningStyle === "deep"
      && (lessons.length === 1
        ? index === 0
        : index === Math.min(1, lessons.length - 1) || index === lessons.length - 1);
    const requiresDrillQuiz = preferredLearningStyle === "drill"
      && index === lessons.length - 1;
    const candidates = preferredLearningStyle === "deep" && index === 0
      ? rankedTypes.filter((candidate) => candidate !== "quiz")
      : rankedTypes;
    const type = requiresDeepQuiz || requiresDrillQuiz
      ? "quiz"
      : lessons.length > 1
        ? candidates.find((candidate) => !used.has(candidate)) ?? candidates[0]
        : candidates[0];
    used.add(type);

    if (type === lesson.activity.type) return lesson;
    return {
      ...lesson,
      activity: {
        ...lesson.activity,
        type,
        instruction: instructionFor(type, lesson.activity.learning_goal),
      },
    };
  });
}

function rankTypes(lesson: LessonPlan): ActivityType[] {
  const text = [
    lesson.title,
    lesson.objective,
    ...lesson.key_points,
    lesson.activity.learning_goal,
    lesson.activity.instruction,
  ].join(" ");

  return [...activityTypes].sort((left, right) => {
    const scoreDifference = score(right, text, lesson.activity.type) - score(left, text, lesson.activity.type);
    return scoreDifference || activityTypes.indexOf(left) - activityTypes.indexOf(right);
  });
}

function score(type: ActivityType, text: string, teacherChoice: ActivityType): number {
  signals[type].lastIndex = 0;
  const matches = text.match(signals[type])?.length ?? 0;
  return matches * 3 + (type === teacherChoice ? 1 : 0);
}

function instructionFor(type: ActivityType, learningGoal: string): string {
  switch (type) {
    case "quiz": return `Answer three short questions to demonstrate this goal: ${learningGoal}`;
    case "mini_puzzle": return `Arrange the steps in the correct order to demonstrate this goal: ${learningGoal}`;
    case "arrow_matching": return `Connect each concept with its matching explanation to demonstrate this goal: ${learningGoal}`;
    case "category_sort": return `Sort each example into the correct category to demonstrate this goal: ${learningGoal}`;
    case "memory_match": return `Match each key term with its meaning to demonstrate this goal: ${learningGoal}`;
  }
}
