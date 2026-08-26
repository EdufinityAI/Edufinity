import Fastify from "fastify";
import { describe, expect, it, vi } from "vitest";
import { registerHealthController } from "./health.controller.js";

describe("database warmup", () => {
  it("does not block Fastify startup when the database never responds", async () => {
    const warmupDatabase = vi.fn(() => new Promise<void>(() => {}));
    const app = Fastify({ pluginTimeout: 50 });
    registerHealthController(app, {
      healthCheck: async () => ({ status: "ok", responseTimeMs: 1 }),
      warmupDatabase,
    }, true, 10);

    await expect(app.ready()).resolves.toBeDefined();
    expect(warmupDatabase).toHaveBeenCalledOnce();
    await app.close();
  });
});
