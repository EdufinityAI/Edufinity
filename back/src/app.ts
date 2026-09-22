import Fastify from "fastify";
import { z } from "zod";
import { registerAuthentication, type AuthDependencies } from "./auth/auth.plugin.js";
import { ClerkIdentityProvider } from "./auth/clerk-identity.provider.js";
import { UserRepository } from "./auth/user.repository.js";
import type { AppConfig } from "./config.js";
import { registerCourseController } from "./connector/course.controller.js";
import { GenieTeacherBridge, type CourseCreationBridge } from "./connector/genie-teacher.bridge.js";
import { LearningConnector } from "./connector/learning.connector.js";
import { ExplicatorService } from "./explicator/explicator.service.js";
import { DiscussionRepository } from "./genie/genie.repository.js";
import { registerGenieControllers } from "./genie/index.js";
import { registerHealthController } from "./health.controller.js";
import { LlmRateLimitError, LlmTimeoutError, type LlmClient, type StructuredLlmClient } from "./llm/index.js";
import { registerSecurity } from "./security/security.plugin.js";
import { CourseFileRenderer } from "./teacher/course-file.renderer.js";
import { CourseRepository } from "./teacher/course.repository.js";
import { TeacherService } from "./teacher/teacher.service.js";
import { TerractiveService } from "./terractive/terractive.service.js";
import { TerractiveTemplateRenderer } from "./terractive/template.renderer.js";

export function createApp(
  config: AppConfig,
  repository = new DiscussionRepository(config.DATABASE_URL),
  llm?: LlmClient & Partial<StructuredLlmClient>,
  courseRepository = new CourseRepository(config.DATABASE_URL),
  courseBridge?: CourseCreationBridge,
  authDependencies?: AuthDependencies,
) {
  if (!llm) throw new Error("An LLM client is required");
  const app = Fastify({
    logger: {
      redact: {
        paths: [
          "req.headers.authorization",
          "req.headers.cookie",
          "request.headers.authorization",
          "request.headers.cookie",
          "headers.authorization",
          "headers.cookie",
          "*.password",
          "*.secret",
          "*.token",
          "*.apiKey",
        ],
        censor: "[REDACTED]",
      },
    },
    bodyLimit: 16_384,
    requestTimeout: config.REQUEST_TIMEOUT_MS ?? 130_000,
    trustProxy: config.TRUSTED_PROXIES?.length ? config.TRUSTED_PROXIES : false,
  });
  const authentication = authDependencies ?? {
    identityProvider: new ClerkIdentityProvider(config),
    users: new UserRepository(config.DATABASE_URL),
  };
  app.addHook("onClose", async () => {
    const closableRepository = repository as Partial<Pick<DiscussionRepository, "close">>;
    const closableCourseRepository = courseRepository as Partial<Pick<CourseRepository, "close">>;
    await Promise.all([
      closableRepository.close?.(),
      closableCourseRepository.close?.(),
      authentication.users.close?.(),
    ]);
  });

  const structuredLlm = toStructuredLlm(llm);
  const courseConnector = new LearningConnector(
    new TeacherService(structuredLlm),
    new TerractiveService(structuredLlm),
    new TerractiveTemplateRenderer(),
    new CourseFileRenderer(),
    courseRepository,
  );
  const courseCreator = courseBridge ?? new GenieTeacherBridge(courseConnector);

  registerAuthentication(app, config, authentication);
  registerSecurity(app, config);
  // @fastify/rate-limit attaches its hooks as routes are registered. Waiting
  // for the security plugins to boot ensures every route receives those hooks.
  app.after((error) => {
    if (error) throw error;
    registerHealthController(
      app,
      repository,
      config.DATABASE_ENABLE_WARMUP === "true",
      config.DATABASE_WARMUP_TIMEOUT_MS,
    );
    registerGenieControllers(app, { config, repository, llm, courseCreator });
    registerCourseController(
      app,
      courseConnector,
      courseRepository,
      new ExplicatorService(structuredLlm),
      config,
    );
  });

  app.setErrorHandler((error, _request, reply) => {
    app.log.error({ errorName: error instanceof Error ? error.name : "UnknownError" }, "Request failed");
    if (error instanceof z.ZodError) return reply.code(400).send({ error: "invalid_request", details: z.flattenError(error) });
    if (error instanceof LlmRateLimitError) {
      return reply.code(429).send({
        error: "llm_rate_limited",
        message: "The AI provider quota is exhausted. Retry later or configure another provider.",
      });
    }
    if (error instanceof LlmTimeoutError) {
      return reply.code(504).send({
        error: "llm_timeout",
        message: "The AI provider took too long to respond. Please try again.",
      });
    }
    return reply.code(500).send({ error: "internal_error" });
  });
  return app;
}

function toStructuredLlm(llm: LlmClient & Partial<StructuredLlmClient>): StructuredLlmClient {
  return {
    generate<T>(schema: z.ZodType<T>, input: { system: string; prompt: string; maxOutputTokens?: number }) {
      if (!llm.generate) {
        throw new Error("The configured LLM client does not support structured course generation");
      }
      return llm.generate(schema, input);
    },
  };
}
