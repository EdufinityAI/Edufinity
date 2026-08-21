import type { FastifyInstance } from "fastify";

export interface DatabaseHealthInfo {
  status: "ok" | "error" | "slow";
  responseTimeMs: number;
  message?: string;
}

export interface DatabaseHealthCheck {
  healthCheck(): Promise<DatabaseHealthInfo>;
  warmupDatabase?(): Promise<void>;
}

export function registerHealthController(
  app: FastifyInstance,
  database: DatabaseHealthCheck,
  enableWarmup = true,
  warmupTimeoutMs = 5_000,
) {
  app.get("/health", async (_request, reply) => {
    try {
      const healthInfo = await database.healthCheck();
      const responseCode = healthInfo.status === "error" ? 503 : 200;
      const response = {
        status: healthInfo.status === "ok" ? "ok" : "error",
        database: healthInfo.status,
        responseTimeMs: healthInfo.responseTimeMs,
        message: healthInfo.message,
      };
      return reply.code(responseCode).send(response);
    } catch (error) {
      app.log.error(error);
      return reply.code(503).send({
        status: "error",
        database: "unavailable",
        message: error instanceof Error ? error.message : "Unknown database error",
      });
    }
  });

  if (enableWarmup && database.warmupDatabase) {
    app.addHook("onReady", () => {
      void warmupDatabase(app, database, warmupTimeoutMs);
    });
  }
}

async function warmupDatabase(
  app: FastifyInstance,
  database: DatabaseHealthCheck,
  timeoutMs: number,
) {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      database.warmupDatabase?.(),
      new Promise<never>((_resolve, reject) => {
        timeout = setTimeout(
          () => reject(new Error(`Database warmup timed out after ${timeoutMs}ms`)),
          timeoutMs,
        );
      }),
    ]);
    app.log.info("Database warmed up successfully");
  } catch (error) {
    app.log.warn({ err: error }, "Database warmup failed (non-blocking)");
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}
