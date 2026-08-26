import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { listDiscussionsSchema } from "./discussion.schemas.js";
import type { DiscussionControllerDependencies } from "./types.js";

export function registerListDiscussionsController(
  app: FastifyInstance,
  { repository }: DiscussionControllerDependencies,
) {
  app.get("/v1/discussions", async (request, reply) => {
    const input = listDiscussionsSchema.safeParse(request.query);
    if (!input.success) {
      return reply.code(400).send({
        error: "invalid_request",
        details: z.flattenError(input.error),
      });
    }

    const discussions = await repository.listDiscussions(
      input.data.user_id,
      input.data.limit,
      input.data.cursor,
    );

    return {
      discussions,
      next_cursor:
        discussions.length === input.data.limit
          ? (discussions.at(-1)?.updatedAt ?? null)
          : null,
    };
  });
}
