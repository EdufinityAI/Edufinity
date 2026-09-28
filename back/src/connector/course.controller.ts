import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { AppConfig } from "../config.js";
import type { ExplicatorService } from "../explicator/explicator.service.js";
import { expensiveRateLimit } from "../security/security.plugin.js";
import type { CourseRepository } from "../teacher/course.repository.js";
import { toCourseFileResponse, toCourseResponse, toCourseSummaryResponse } from "./course.presenter.js";
import {
  completeLessonRequestSchema,
  courseParamsSchema,
  courseQuerySchema,
  createCourseRequestSchema,
  explicateSelectionRequestSchema,
  lessonProgressParamsSchema,
  nextLessonRequestSchema,
} from "./course.schema.js";
import { toFollowUpOption } from "./follow-up-suggestion.js";
import type { LearningConnector } from "./learning.connector.js";

export function registerCourseController(
  app: FastifyInstance,
  connector: LearningConnector,
  courses: CourseRepository,
  explicator: ExplicatorService,
  config: AppConfig,
) {
  app.post("/v1/courses", {
    config: { rateLimit: expensiveRateLimit(config) },
  }, async (request, reply) => {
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

  app.get("/v1/courses", async (request, reply) => {
    const query = courseQuerySchema.safeParse(request.query);
    if (!query.success) {
      return reply.code(400).send({ error: "invalid_request" });
    }

    const userCourses = await courses.listCourses(query.data.user_id);
    return { courses: userCourses.map(toCourseSummaryResponse) };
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

  app.post("/v1/courses/:courseId/lessons/:lessonId/complete", async (request, reply) => {
    const params = lessonProgressParamsSchema.safeParse(request.params);
    const input = completeLessonRequestSchema.safeParse(request.body);
    if (!params.success || !input.success) {
      return reply.code(400).send({ error: "invalid_request" });
    }

    const course = await courses.getCourse(params.data.courseId, input.data.user_id);
    if (!course) return reply.code(404).send({ error: "course_not_found" });

    const activityAvailable = course.document.activities.some(
      ({ lesson_id }) => lesson_id === params.data.lessonId,
    );
    if (!activityAvailable) return reply.code(400).send({ error: "lesson_not_available" });

    const updatedCourse = await courses.completeLesson(
      course.id,
      course.userId,
      params.data.lessonId,
    );
    if (!updatedCourse) return reply.code(404).send({ error: "course_not_found" });
    return { course: toCourseResponse(updatedCourse) };
  });

  app.get("/v1/courses/:courseId/activities/:lessonId", async (request, reply) => {
    const params = lessonProgressParamsSchema.safeParse(request.params);
    const query = courseQuerySchema.safeParse(request.query);
    if (!params.success || !query.success) {
      return reply.code(400).send({ error: "invalid_request" });
    }

    const course = await courses.getCourse(params.data.courseId, query.data.user_id);
    if (!course) return reply.code(404).send({ error: "course_not_found" });

    const activity = course.document.activities.find(
      ({ lesson_id }) => lesson_id === params.data.lessonId,
    );
    if (!activity) return reply.code(404).send({ error: "activity_not_found" });

    return {
      document: await connector.renderActivityDocument(activity, reply.cspNonce.script),
    };
  });

  app.post("/v1/courses/:courseId/next-lesson", {
    config: { rateLimit: expensiveRateLimit(config) },
  }, async (request, reply) => {
    const params = courseParamsSchema.safeParse(request.params);
    const input = nextLessonRequestSchema.safeParse(request.body);
    if (!params.success || !input.success) {
      return reply.code(400).send({ error: "invalid_request" });
    }

    const course = await courses.getCourse(params.data.courseId, input.data.user_id);
    if (!course) return reply.code(404).send({ error: "course_not_found" });

    const updatedCourse = await connector.generateNextLesson(course);
    if (!updatedCourse) {
      const followUpOptions = course.document.plan.follow_up_courses.map(toFollowUpOption);

      if (input.data.suggestion_id === undefined) {
        return {
          action: "follow_up_selection_required",
          message: "The course is complete. Choose a follow-up by sending its suggestion_id.",
          follow_up_options: followUpOptions,
        };
      }

      const selectedFollowUp = followUpOptions.find(({ id }) => id === input.data.suggestion_id);
      if (!selectedFollowUp) {
        return reply.code(400).send({ error: "invalid_follow_up_selection" });
      }
      const followUpCourse = await connector.createFollowUpCourse(course, selectedFollowUp);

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

  app.post("/v1/courses/:courseId/explicate", {
    config: { rateLimit: expensiveRateLimit(config) },
  }, async (request, reply) => {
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
    const htmlContent = await connector.renderCourseFile(course, reply.cspNonce.script);

    return reply
      .type("text/html; charset=utf-8")
      .header("content-disposition", `inline; filename="${course.fileName}"`)
      .send(htmlContent);
  });
}
