import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { expensiveRateLimit } from "../../security/security.plugin.js";
import { learningModeResponse } from "../learning-mode.js";
import { respondToLearner, toAiResponse } from "../services/learning-response.service.js";
import { startDiscussionSchema } from "./discussion.schemas.js";
import type { DiscussionControllerDependencies } from "./types.js";

export function registerStartDiscussionController(
  app: FastifyInstance,
  { config, repository, llm }: DiscussionControllerDependencies,
) {
  app.post("/v1/discussions/start_discussion", {
    config: { rateLimit: expensiveRateLimit(config) },
  }, async (request, reply) => {
    const input = startDiscussionSchema.safeParse(request.body);
    if (!input.success) {
      return reply.code(400).send({
        error: "invalid_request",
        details: z.flattenError(input.error),
      });
    }

    const discussion = await repository.createDiscussion(input.data.user_id, input.data.message);
    const learnerMessage = await repository.addMessage(discussion.id, {
      role: "user",
      content: input.data.message,
    });
    const ai = await respondToLearner(llm, learnerMessage.content, [
      { role: "user", content: learnerMessage.content },
    ]);

    if (ai.ready_to_create_course) {
      const learningMode = learningModeResponse();
      const assistantMessage = await repository.addMessage(discussion.id, {
        role: "assistant",
        content: learningMode.message,
        options: learningMode.options,
        provider: config.LLM_PROVIDER,
        model: config.LLM_MODEL,
      });
      return reply.code(201).send({ discussion, ai_response: toAiResponse(assistantMessage) });
    }

    const assistantMessage = await repository.addMessage(discussion.id, {
      role: "assistant",
      content: ai.message,
      options: ai.options,
      provider: config.LLM_PROVIDER,
      model: config.LLM_MODEL,
    });

    return reply.code(201).send({
      discussion,
      ai_response: toAiResponse(assistantMessage),
    });
  });
}
