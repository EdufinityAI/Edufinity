import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import type { FastifyInstance } from "fastify";
import type { AppConfig } from "../config.js";

const DEFAULT_API_RATE_LIMIT_MAX = 120;
const DEFAULT_RATE_LIMIT_WINDOW_MS = 60_000;
const DEFAULT_EXPENSIVE_RATE_LIMIT_MAX = 12;

export function registerSecurity(app: FastifyInstance, config: AppConfig): void {
  const production = config.NODE_ENV === "production";

  app.register(cors, {
    origin: config.CLERK_AUTHORIZED_PARTIES,
    credentials: false,
    methods: ["GET", "HEAD", "POST", "OPTIONS"],
    allowedHeaders: ["authorization", "content-type"],
    exposedHeaders: ["ratelimit-limit", "ratelimit-remaining", "ratelimit-reset", "retry-after"],
    maxAge: 600,
    strictPreflight: true,
  });

  app.register(helmet, {
    global: true,
    enableCSPNonces: true,
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        defaultSrc: ["'none'"],
        baseUri: ["'none'"],
        connectSrc: ["'self'"],
        fontSrc: ["'self'", "data:"],
        formAction: ["'none'"],
        frameAncestors: ["'self'"],
        frameSrc: ["'self'"],
        imgSrc: ["'self'", "data:"],
        objectSrc: ["'none'"],
        scriptSrc: ["'self'"],
        scriptSrcAttr: ["'none'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        ...(production ? { upgradeInsecureRequests: [] } : {}),
      },
    },
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: "same-site" },
    referrerPolicy: { policy: "no-referrer" },
    strictTransportSecurity: production
      ? { maxAge: 31_536_000, includeSubDomains: true }
      : false,
  });

  app.register(rateLimit, {
    global: true,
    hook: "preHandler",
    max: config.API_RATE_LIMIT_MAX ?? DEFAULT_API_RATE_LIMIT_MAX,
    timeWindow: config.API_RATE_LIMIT_WINDOW_MS ?? DEFAULT_RATE_LIMIT_WINDOW_MS,
    cache: 5_000,
    continueExceeding: true,
    enableDraftSpec: true,
    keyGenerator: (request) => request.auth?.session.userId ?? request.ip,
    allowList: (request) => request.url === "/health",
    errorResponseBuilder: () => ({
      statusCode: 429,
      error: "rate_limited",
      message: "Too many requests. Please wait and try again.",
    }),
    onExceeded: (request) => {
      request.log.warn({ userId: request.auth?.session.userId ?? null }, "API rate limit exceeded");
    },
  });

  app.addHook("onSend", async (request, reply, payload) => {
    reply.header("permissions-policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=()");
    if (request.url.startsWith("/v1/")) {
      reply.header("cache-control", "no-store");
      reply.header("pragma", "no-cache");
    }
    return payload;
  });
}

export function expensiveRateLimit(config: AppConfig) {
  return {
    max: config.EXPENSIVE_RATE_LIMIT_MAX ?? DEFAULT_EXPENSIVE_RATE_LIMIT_MAX,
    timeWindow: config.API_RATE_LIMIT_WINDOW_MS ?? DEFAULT_RATE_LIMIT_WINDOW_MS,
    groupId: "llm",
  };
}
