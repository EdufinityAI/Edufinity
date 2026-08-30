import type { FastifyInstance } from "fastify";
import { registerListDiscussionsController } from "./controllers/list-discussions.controller.js";
import { registerReplyToDiscussionController } from "./controllers/reply-to-discussion.controller.js";
import { registerStartDiscussionController } from "./controllers/start-discussion.controller.js";
import type { DiscussionControllerDependencies } from "./controllers/types.js";

export function registerGenieControllers(
  app: FastifyInstance,
  dependencies: DiscussionControllerDependencies,
) {
  registerStartDiscussionController(app, dependencies);
  registerReplyToDiscussionController(app, dependencies);
  registerListDiscussionsController(app, dependencies);
}
