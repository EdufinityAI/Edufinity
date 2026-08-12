import type { FastifyInstance } from "fastify";

export function registerHealthController(app: FastifyInstance) {
  app.get("/health", async () => ({ status: "ok" }));
}
