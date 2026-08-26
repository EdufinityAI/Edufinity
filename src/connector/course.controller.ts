import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { ExplicatorService } from "../explicator/explicator.service.js";
import type { CourseRepository } from "../teacher/course.repository.js";
import { toCourseFileResponse, toCourseResponse } from "./course.presenter.js";
import {
  courseParamsSchema,
  courseQuerySchema,
  createCourseRequestSchema,
  explicateSelectionRequestSchema,
  nextLessonRequestSchema,
} from "./course.schema.js";
import type { LearningConnector } from "./learning.connector.js";

export function registerCourseController(
  app: FastifyInstance,
  connector: LearningConnector,
  courses: CourseRepository,
  explicator: ExplicatorService,
) {
  app.post("/v1/courses", async (request, reply) => {
    const input = createCourseRequestSchema.safeParse(request.body);
    if (!input.success) {
      return reply.code(400).send({ error: "invalid_request", details: z.flattenError(input.error) });
    }

    const course = await connector.createCourse(input.data);
    return reply.code(201).send({
      course: toCourseResponse(course),
      file: toCourseFileResponse(course),
    });
  });

  app.get("/v1/courses/:courseId", async (request, reply) => {
    const params = courseParamsSchema.safeParse(request.params);
    const query = courseQuerySchema.safeParse(request.query);
    if (!params.success || !query.success) {
      return reply.code(400).send({ error: "invalid_request" });
    }

    const course = await courses.getCourse(params.data.courseId, query.data.user_id);
    if (!course) return reply.code(404).send({ error: "course_not_found" });
    return { course: toCourseResponse(course) };
  });

  app.post("/v1/courses/:courseId/next-lesson", async (request, reply) => {
    const params = courseParamsSchema.safeParse(request.params);
    const input = nextLessonRequestSchema.safeParse(request.body);
    if (!params.success || !input.success) {
      return reply.code(400).send({ error: "invalid_request" });
    }

    const course = await courses.getCourse(params.data.courseId, input.data.user_id);
    if (!course) return reply.code(404).send({ error: "course_not_found" });

    const updatedCourse = await connector.generateNextLesson(course);
    if (!updatedCourse) {
      const followUpOptions = course.document.plan.follow_up_courses.map((option, index) => ({
        index: index + 1,
        ...option,
      }));

      if (input.data.follow_up_index === undefined) {
        return {
          action: "follow_up_selection_required",
          message: "The course is complete. Choose a follow-up by sending follow_up_index from 1 to 3.",
          follow_up_options: followUpOptions,
        };
      }

      const selectedFollowUp = followUpOptions[input.data.follow_up_index - 1];
      const followUpCourse = await connector.createFollowUpCourse(course, input.data.follow_up_index);
      if (!selectedFollowUp || !followUpCourse) {
        return reply.code(400).send({ error: "invalid_follow_up_selection" });
      }

      return reply.code(201).send({
        action: "follow_up_course_created",
        selected_follow_up: selectedFollowUp,
        course: toCourseResponse(followUpCourse),
        file: toCourseFileResponse(followUpCourse),
      });
    }

    const lessonIndex = updatedCourse.document.activities.length - 1;
    return {
      course: toCourseResponse(updatedCourse),
      lesson: {
        index: lessonIndex + 1,
        total: updatedCourse.document.plan.lessons.length,
        ...updatedCourse.document.plan.lessons[lessonIndex],
      },
      file: toCourseFileResponse(updatedCourse),
    };
  });

  app.post("/v1/courses/:courseId/explicate", async (request, reply) => {
    const params = courseParamsSchema.safeParse(request.params);
    const input = explicateSelectionRequestSchema.safeParse(request.body);
    if (!params.success || !input.success) {
      return reply.code(400).send({ error: "invalid_request" });
    }

    const course = await courses.getCourse(params.data.courseId, input.data.user_id);
    if (!course) return reply.code(404).send({ error: "course_not_found" });

    if (
      input.data.lesson_id
      && !course.document.plan.lessons.some(({ id }) => id === input.data.lesson_id)
    ) {
      return reply.code(400).send({ error: "lesson_not_found" });
    }

    const explication = await explicator.explain(course, {
      selectedText: input.data.selected_text,
      lessonId: input.data.lesson_id,
    });

    return {
      explication: {
        selected_text: input.data.selected_text,
        ...explication,
      },
    };
  });

  app.get("/v1/courses/:courseId/file", async (request, reply) => {
    const params = courseParamsSchema.safeParse(request.params);
    const query = courseQuerySchema.safeParse(request.query);
    if (!params.success || !query.success) {
      return reply.code(400).send({ error: "invalid_request" });
    }

    const course = await courses.getCourse(params.data.courseId, query.data.user_id);
    if (!course) return reply.code(404).send({ error: "course_not_found" });
    const htmlContent = await connector.renderCourseFile(course);

    return reply
      .type("text/html; charset=utf-8")
      .header("content-disposition", `inline; filename="${course.fileName}"`)
      .send(htmlContent);
  });
}
