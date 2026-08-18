import type { FastifyInstance } from "fastify";

export interface DatabaseHealthCheck {
  healthCheck(): Promise<void>;
}

export function registerHealthController(app: FastifyInstance, database: DatabaseHealthCheck) {
  app.get("/health", async (_request, reply) => {
    try {
      await database.healthCheck();
      return { status: "ok", database: "ok" };
    } catch {
      return reply.code(503).send({ status: "error", database: "unavailable" });
    }
  });
}
