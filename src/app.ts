import Fastify from "fastify";
import { z } from "zod";
import type { AppConfig } from "./config.js";
import { isExplicitlyOutOfScope, OUT_OF_SCOPE_RESPONSE, type AiResponse, type LlmClient } from "./llm.js";
import { DiscussionRepository } from "./repository.js";

const userId = z.string().min(1).max(128);
const message = z.string().trim().min(1).max(4_000);
const startSchema = z.object({ user_id: userId, message });
const replySchema = z.object({ user_id: userId, message });
const listSchema = z.object({
  user_id: userId,
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.string().datetime({ offset: true }).optional(),
});

export function createApp(config: AppConfig, repository = new DiscussionRepository(config.DATABASE_URL), llm?: LlmClient) {
  if (!llm) throw new Error("An LLM client is required");
  const app = Fastify({ logger: true, bodyLimit: 16_384 });

  app.get("/health", async () => ({ status: "ok" }));

  app.post("/v1/discussions/start_discussion", async (request, reply) => {
    const input = startSchema.safeParse(request.body);
    if (!input.success) return reply.code(400).send({ error: "invalid_request", details: input.error.flatten() });

    const discussion = await repository.createDiscussion(input.data.user_id, input.data.message);
    const learnerMessage = await repository.addMessage(discussion.id, "user", input.data.message);
    const ai = await respondToLearner(llm, learnerMessage.content, [{ role: "user", content: learnerMessage.content }]);
    const assistantMessage = await repository.addMessage(discussion.id, "assistant", ai.message, ai.options, config.LLM_PROVIDER, config.LLM_MODEL);

    return reply.code(201).send({ discussion, ai_response: toAiResponse(assistantMessage) });
  });

  app.post("/v1/discussions/:discussionId/reply", async (request, reply) => {
    const params = z.object({ discussionId: z.string().uuid() }).safeParse(request.params);
    const input = replySchema.safeParse(request.body);
    if (!params.success || !input.success) return reply.code(400).send({ error: "invalid_request", details: { params: params.success ? undefined : params.error.flatten(), body: input.success ? undefined : input.error.flatten() } });

    const discussion = await repository.getDiscussion(params.data.discussionId, input.data.user_id);
    if (!discussion) return reply.code(404).send({ error: "discussion_not_found" });

    await repository.addMessage(discussion.id, "user", input.data.message);
    const history = await repository.getHistory(discussion.id);
    const ai = await respondToLearner(llm, input.data.message, history.map(({ role, content }) => ({ role, content })));
    const assistantMessage = await repository.addMessage(discussion.id, "assistant", ai.message, ai.options, config.LLM_PROVIDER, config.LLM_MODEL);
    return { discussion_id: discussion.id, ai_response: toAiResponse(assistantMessage) };
  });

  app.get("/v1/discussions", async (request, reply) => {
    const input = listSchema.safeParse(request.query);
    if (!input.success) return reply.code(400).send({ error: "invalid_request", details: input.error.flatten() });
    const discussions = await repository.listDiscussions(input.data.user_id, input.data.limit, input.data.cursor);
    return { discussions, next_cursor: discussions.length === input.data.limit ? discussions.at(-1)?.updatedAt ?? null : null };
  });

  app.setErrorHandler((error, _request, reply) => {
    app.log.error(error);
    if (error instanceof z.ZodError) return reply.code(400).send({ error: "invalid_request", details: error.flatten() });
    return reply.code(500).send({ error: "internal_error" });
  });
  return app;
}

function toAiResponse(message: { id: string; content: string; options: unknown; createdAt: string }) {
  return { message_id: message.id, message: message.content, options: message.options, created_at: message.createdAt };
}

async function respondToLearner(llm: LlmClient, latestMessage: string, history: Array<{ role: "user" | "assistant"; content: string }>): Promise<AiResponse> {
  if (isExplicitlyOutOfScope(latestMessage)) return { message: OUT_OF_SCOPE_RESPONSE, options: [] };
  return llm.respond(history);
}
