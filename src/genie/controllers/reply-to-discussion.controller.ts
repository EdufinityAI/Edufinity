import type { FastifyInstance } from "fastify";
import { z } from "zod";
import {
  CREATE_COURSE_OPTION_ID,
  isCourseCreationRequest,
  respondToLearner,
  toAiResponse,
} from "../services/learning-response.service.js";
import { resolveReply } from "../services/option-selection.service.js";
import { hasReachedGenieQuestionLimit } from "../services/question-limit.service.js";
import { discussionParamsSchema, replyToDiscussionSchema } from "./discussion.schemas.js";
import type { DiscussionControllerDependencies } from "./types.js";

export function registerReplyToDiscussionController(
  app: FastifyInstance,
  { config, repository, llm, courseCreator }: DiscussionControllerDependencies,
) {
  app.post("/v1/discussions/:discussionId/reply", async (request, reply) => {
    const params = discussionParamsSchema.safeParse(request.params);
    const input = replyToDiscussionSchema.safeParse(request.body);

    if (!params.success || !input.success) {
      return reply.code(400).send({
        error: "invalid_request",
        details: {
          params: params.success ? undefined : z.flattenError(params.error),
          body: input.success ? undefined : z.flattenError(input.error),
        },
      });
    }

    const discussion = await repository.getDiscussion(params.data.discussionId, input.data.user_id);
    if (!discussion) {
      return reply.code(404).send({ error: "discussion_not_found" });
    }

    const history = await repository.getHistory(discussion.id);
    const resolvedReply = resolveReply(input.data, history);
    if (!resolvedReply) {
      return reply.code(400).send({ error: "invalid_option_id" });
    }

    await repository.addMessage(discussion.id, {
      role: "user",
      content: resolvedReply.message,
      selectedOptionId: resolvedReply.selectedOptionId,
    });
    const updatedHistory = [
      ...history.map(({ role, content }) => ({ role, content })),
      { role: "user" as const, content: resolvedReply.message },
    ];

    if (
      resolvedReply.selectedOptionId === CREATE_COURSE_OPTION_ID
      || isCourseCreationRequest(resolvedReply.message)
      || hasReachedGenieQuestionLimit(history, config.GENIE_MAX_QUESTIONS)
    ) {
      const generatedCourse = await courseCreator.createCourseFromDiscussion(
        input.data.user_id,
        updatedHistory,
      );
      const assistantMessage = await repository.addMessage(discussion.id, {
        role: "assistant",
        content: "Your interactive course is ready.",
      });

      return {
        discussion_id: discussion.id,
        ai_response: toAiResponse(assistantMessage),
        ...generatedCourse,
      };
    }

    const ai = await respondToLearner(
      llm,
      resolvedReply.message,
      updatedHistory,
    );
    const assistantMessage = await repository.addMessage(discussion.id, {
      role: "assistant",
      content: ai.message,
      options: ai.options,
      provider: config.LLM_PROVIDER,
      model: config.LLM_MODEL,
    });

    return {
      discussion_id: discussion.id,
      ai_response: toAiResponse(assistantMessage),
    };
  });
}
