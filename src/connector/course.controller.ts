import type { FastifyInstance } from "fastify";
import type { CourseRepository } from "../teacher/course.repository.js";
import { toCourseFileResponse, toCourseResponse } from "./course.presenter.js";
import {
  courseParamsSchema,
  courseQuerySchema,
  createCourseRequestSchema,
} from "./course.schema.js";
import type { LearningConnector } from "./learning.connector.js";

export function registerCourseController(
  app: FastifyInstance,
  connector: LearningConnector,
  courses: CourseRepository,
) {
  app.post("/v1/courses", async (request, reply) => {
    const input = createCourseRequestSchema.safeParse(request.body);
    if (!input.success) {
      return reply.code(400).send({ error: "invalid_request", details: input.error.flatten() });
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
