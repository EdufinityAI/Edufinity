import type { FastifyInstance, FastifyRequest } from "fastify";
import type { AppConfig } from "../config.js";
import type { IdentityProvider, RequestAuthContext, UserStore } from "./auth.types.js";

declare module "fastify" {
  interface FastifyRequest {
    auth: RequestAuthContext | null;
  }
}

export type AuthDependencies = {
  identityProvider: IdentityProvider;
  users: UserStore;
  now?: () => Date;
};

export function registerAuthentication(
  app: FastifyInstance,
  config: AppConfig,
  dependencies: AuthDependencies,
) {
  const now = dependencies.now ?? (() => new Date());
  app.decorateRequest("auth", null);

  app.addHook("preHandler", async (request, reply) => {
    if (!request.url.startsWith("/v1/")) return;

    let session;
    try {
      session = await dependencies.identityProvider.authenticate(request);
    } catch (error) {
      request.log.error({ errorName: errorName(error) }, "Clerk token verification failed unexpectedly");
      return reply.code(503).send({
        error: "authentication_unavailable",
        message: "Authentication is temporarily unavailable.",
      });
    }

    if (!session) {
      return reply.code(401).send({
        error: "unauthorized",
        message: "A valid, unexpired Clerk user token is required.",
      });
    }

    let user = await dependencies.users.findByClerkUserId(session.userId);
    const isStale = !user
      || now().getTime() - user.lastSyncedAt.getTime() >= config.CLERK_USER_SYNC_INTERVAL_MS;

    if (isStale) {
      try {
        const profile = await dependencies.identityProvider.getUser(session.userId);
        user = await dependencies.users.upsert(profile);
      } catch (error) {
        if (!user) {
          request.log.error({ errorName: errorName(error), clerkUserId: session.userId }, "Initial Clerk user synchronization failed");
          return reply.code(503).send({
            error: "identity_sync_failed",
            message: "The authenticated user could not be synchronized.",
          });
        }
        request.log.warn({ errorName: errorName(error), clerkUserId: session.userId }, "Using stale application user after Clerk sync failed");
      }
    }

    if (!user) {
      return reply.code(503).send({
        error: "identity_sync_failed",
        message: "The authenticated user could not be synchronized.",
      });
    }

    if (user.banned || user.locked) {
      return reply.code(403).send({
        error: "account_disabled",
        message: "This Clerk account is not allowed to access Edufinity.",
      });
    }

    request.auth = { session, user };
    applyVerifiedUserId(request, session.userId);
  });

  app.get("/v1/auth/me", async (request, reply) => {
    if (!request.auth) return reply.code(401).send({ error: "unauthorized" });
    const { session, user } = request.auth;
    const currentTime = now();
    return {
      user: {
        id: user.id,
        clerk_user_id: user.clerkUserId,
        primary_email: user.primaryEmail,
        first_name: user.firstName,
        last_name: user.lastName,
        username: user.username,
        image_url: user.imageUrl,
        banned: user.banned,
        locked: user.locked,
        clerk_created_at: user.clerkCreatedAt.toISOString(),
        clerk_updated_at: user.clerkUpdatedAt.toISOString(),
        last_sign_in_at: user.lastSignInAt?.toISOString() ?? null,
        last_synced_at: user.lastSyncedAt.toISOString(),
      },
      session: {
        id: session.sessionId,
      },
      token: {
        issued_at: session.issuedAt.toISOString(),
        expires_at: session.expiresAt.toISOString(),
        expires_in_seconds: Math.max(0, Math.floor((session.expiresAt.getTime() - currentTime.getTime()) / 1_000)),
      },
    };
  });
}

function applyVerifiedUserId(request: FastifyRequest, userId: string): void {
  if (request.body === undefined || request.body === null) {
    request.body = { user_id: userId };
  } else if (isRecord(request.body)) {
    request.body = { ...request.body, user_id: userId };
  }

  if (isRecord(request.query)) {
    Object.assign(request.query, { user_id: userId });
  } else {
    request.query = { user_id: userId };
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function errorName(error: unknown): string {
  return error instanceof Error ? error.name : "UnknownError";
}
