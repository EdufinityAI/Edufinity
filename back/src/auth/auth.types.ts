import type { FastifyRequest } from "fastify";

export type AuthenticatedSession = {
  userId: string;
  sessionId: string | null;
  issuedAt: Date;
  expiresAt: Date;
};

export type IdentityProfile = {
  clerkUserId: string;
  primaryEmail: string | null;
  firstName: string | null;
  lastName: string | null;
  username: string | null;
  imageUrl: string | null;
  banned: boolean;
  locked: boolean;
  clerkCreatedAt: Date;
  clerkUpdatedAt: Date;
  lastSignInAt: Date | null;
};

export type AppUser = IdentityProfile & {
  id: string;
  lastSyncedAt: Date;
  createdAt: Date;
  updatedAt: Date;
};

export type RequestAuthContext = {
  session: AuthenticatedSession;
  user: AppUser;
};

export interface IdentityProvider {
  authenticate(request: FastifyRequest): Promise<AuthenticatedSession | null>;
  getUser(userId: string): Promise<IdentityProfile>;
}

export interface UserStore {
  findByClerkUserId(clerkUserId: string): Promise<AppUser | null>;
  upsert(profile: IdentityProfile): Promise<AppUser>;
  close?(): Promise<void>;
}
