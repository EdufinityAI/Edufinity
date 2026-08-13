import type { Course } from "../teacher/course.repository.js";

export function toCourseResponse(course: Course) {
  return {
    id: course.id,
    user_id: course.userId,
    source_type: course.sourceType,
    title: course.title,
    status: course.status,
    document: course.document,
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
