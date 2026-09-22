import { createClerkClient, verifyToken, type ClerkClient, type User } from "@clerk/backend";
import type { FastifyRequest } from "fastify";
import type { AppConfig } from "../config.js";
import type { AuthenticatedSession, IdentityProfile, IdentityProvider } from "./auth.types.js";

export class ClerkIdentityProvider implements IdentityProvider {
  private readonly client: ClerkClient;

  constructor(
    private readonly config: AppConfig,
    client?: ClerkClient,
    private readonly verifyClerkToken: typeof verifyToken = verifyToken,
  ) {
    this.client = client ?? createClerkClient({
      secretKey: config.CLERK_SECRET_KEY,
      publishableKey: config.CLERK_PUBLISHABLE_KEY,
      jwtKey: normalizeJwtKey(config.CLERK_JWT_KEY),
    });
  }

  async authenticate(request: FastifyRequest): Promise<AuthenticatedSession | null> {
    const state = await this.client.authenticateRequest(toWebRequest(request), {
      acceptsToken: "session_token",
      authorizedParties: this.config.CLERK_AUTHORIZED_PARTIES,
      clockSkewInMs: this.config.CLERK_CLOCK_SKEW_MS,
      jwtKey: normalizeJwtKey(this.config.CLERK_JWT_KEY),
      secretKey: this.config.CLERK_SECRET_KEY,
      publishableKey: this.config.CLERK_PUBLISHABLE_KEY,
    });

    if (!state.isAuthenticated) {
      if (
        state.reason !== "token-type-mismatch"
        || this.config.CLERK_ALLOW_JWT_TEMPLATES !== "true"
      ) return null;
      return this.authenticateJwtTemplate(request);
    }

    const auth = state.toAuth();
    const claims = auth.sessionClaims;
    if (
      !auth.userId
      || !claims
      || !Number.isFinite(claims.iat)
      || !Number.isFinite(claims.exp)
      || claims.exp <= claims.iat
    ) return null;

    return {
      userId: auth.userId,
      sessionId: auth.sessionId ?? null,
      issuedAt: new Date(claims.iat * 1_000),
      expiresAt: new Date(claims.exp * 1_000),
    };
  }

  private async authenticateJwtTemplate(request: FastifyRequest): Promise<AuthenticatedSession | null> {
    const token = getBearerToken(request);
    if (!token) return null;

    try {
      const claims = await this.verifyClerkToken(token, {
        authorizedParties: this.config.CLERK_AUTHORIZED_PARTIES,
        clockSkewInMs: this.config.CLERK_CLOCK_SKEW_MS,
        jwtKey: normalizeJwtKey(this.config.CLERK_JWT_KEY),
        secretKey: this.config.CLERK_SECRET_KEY,
      });

      if (
        typeof claims.sub !== "string"
        || !claims.sub.startsWith("user_")
        || typeof claims.iat !== "number"
        || typeof claims.exp !== "number"
        || !Number.isFinite(claims.iat)
        || !Number.isFinite(claims.exp)
        || claims.exp <= claims.iat
      ) {
        return null;
      }

      return {
        userId: claims.sub,
        sessionId: null,
        issuedAt: new Date(claims.iat * 1_000),
        expiresAt: new Date(claims.exp * 1_000),
      };
    } catch {
      return null;
    }
  }

  async getUser(userId: string): Promise<IdentityProfile> {
    return toIdentityProfile(await this.client.users.getUser(userId));
  }
}

function toWebRequest(request: FastifyRequest): Request {
  const headers = new Headers();
  for (const [name, value] of Object.entries(request.headers)) {
    if (Array.isArray(value)) {
      for (const item of value) headers.append(name, item);
    } else if (value !== undefined) {
      headers.set(name, String(value));
    }
  }

  const host = request.headers.host ?? "localhost";
  const url = new URL(request.raw.url ?? request.url, `${request.protocol}://${host}`);
  return new Request(url, { method: request.method, headers });
}

function toIdentityProfile(user: User): IdentityProfile {
  return {
    clerkUserId: user.id,
    primaryEmail: user.primaryEmailAddress?.emailAddress ?? null,
    firstName: user.firstName,
    lastName: user.lastName,
    username: user.username,
    imageUrl: user.imageUrl || null,
    banned: user.banned,
    locked: user.locked,
    clerkCreatedAt: new Date(user.createdAt),
    clerkUpdatedAt: new Date(user.updatedAt),
    lastSignInAt: user.lastSignInAt === null ? null : new Date(user.lastSignInAt),
  };
}

function normalizeJwtKey(jwtKey: string | undefined): string | undefined {
  return jwtKey?.replace(/\\n/g, "\n");
}

function getBearerToken(request: FastifyRequest): string | null {
  const authorization = request.headers.authorization;
  const match = authorization?.match(/^Bearer\s+(.+)$/i);
  return match?.[1]?.trim() || null;
}
