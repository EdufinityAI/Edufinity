import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { createCourseHandoff } from "../services/course-handoff.service.js";
import { respondToLearner, toAiResponse } from "../services/learning-response.service.js";
import { startDiscussionSchema } from "./discussion.schemas.js";
import type { DiscussionControllerDependencies } from "./types.js";

export function registerStartDiscussionController(
  app: FastifyInstance,
  { config, repository, llm, courseCreator }: DiscussionControllerDependencies,
) {
  app.post("/v1/discussions/start_discussion", async (request, reply) => {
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
      const handoff = await createCourseHandoff({
        discussionId: discussion.id,
        userId: input.data.user_id,
        history: [{ role: "user", content: learnerMessage.content }],
      }, { courseCreator, repository });

      return reply.code(201).send({
        discussion,
        ...handoff,
      });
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
