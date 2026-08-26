import type { Course } from "../teacher/course.repository.js";

export function toCourseResponse(course: Course) {
  const hasRemainingLessons = course.document.activities.length < course.document.plan.lessons.length;
  return {
    id: course.id,
    user_id: course.userId,
    source_type: course.sourceType,
    title: course.title,
    status: course.status,
    document: course.document,
    progress: {
      generated_lessons: course.document.activities.length,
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
    url: `/v1/courses/${course.id}/file?user_id=${encodeURIComponent(course.userId)}`,
  };
}
