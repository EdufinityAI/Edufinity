import type { Course } from "../teacher/course.repository.js";

export function toCourseResponse(course: Course) {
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
      next_lesson_available: course.sourceType === "learning_path"
        && course.document.activities.length < course.document.plan.lessons.length,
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
