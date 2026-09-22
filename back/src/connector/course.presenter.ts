import type { Course } from "../teacher/course.repository.js";

export function toCourseResponse(course: Course) {
  const hasRemainingLessons = course.document.activities.length < course.document.plan.lessons.length;
  const generatedLessonIds = new Set(course.document.activities.map(({ lesson_id }) => lesson_id));
  const completedLessonIds = [...new Set(course.document.completedLessonIds ?? [])]
    .filter((lessonId) => generatedLessonIds.has(lessonId));
  return {
    id: course.id,
    user_id: course.userId,
    source_type: course.sourceType,
    title: course.title,
    status: course.status,
    document: {
      ...course.document,
      completedLessonIds,
    },
    progress: {
      generated_lessons: course.document.activities.length,
      completed_lessons: completedLessonIds.length,
      total_lessons: course.document.plan.lessons.length,
      next_lesson_available: course.sourceType === "learning_path" && hasRemainingLessons,
      follow_up_available: !hasRemainingLessons
        && course.document.plan.follow_up_courses.length > 0,
    },
    created_at: course.createdAt,
    updated_at: course.updatedAt,
  };
}

export function toCourseFileResponse(course: Course) {
  return {
    name: course.fileName,
    mime_type: "text/html",
    url: `/v1/courses/${course.id}/file`,
  };
}

export function toCourseSummaryResponse(course: Course) {
  const response = toCourseResponse(course);
  return {
    id: response.id,
    title: response.title,
    source_type: response.source_type,
    status: response.status,
    audience_level: response.document.plan.audience_level,
    estimated_minutes: response.document.plan.estimated_minutes,
    progress: response.progress,
    created_at: response.created_at,
    updated_at: response.updated_at,
  };
}
