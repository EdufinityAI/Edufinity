import type { AuthDependencies } from "../auth/auth.plugin.js";
import type { AppUser, IdentityProfile } from "../auth/auth.types.js";

export function createTestAuth(userId = "learner"): AuthDependencies {
  let storedUser: AppUser | null = null;
  const profile: IdentityProfile = {
    clerkUserId: userId,
    primaryEmail: `${userId}@example.com`,
    firstName: "Test",
    lastName: "Learner",
    username: null,
    imageUrl: null,
    banned: false,
    locked: false,
    clerkCreatedAt: new Date("2026-01-01T00:00:00.000Z"),
    clerkUpdatedAt: new Date("2026-01-01T00:00:00.000Z"),
    lastSignInAt: new Date("2026-01-01T00:00:00.000Z"),
  };

  return {
    identityProvider: {
      authenticate: async () => ({
        userId,
        sessionId: "sess_test",
        issuedAt: new Date("2026-01-01T00:00:00.000Z"),
        expiresAt: new Date("2099-01-01T00:00:00.000Z"),
      }),
      getUser: async () => profile,
    },
    users: {
      findByClerkUserId: async () => storedUser,
      upsert: async (input) => {
        const now = new Date();
        storedUser = {
          id: `app-${userId}`,
          ...input,
          lastSyncedAt: now,
          createdAt: now,
          updatedAt: now,
        };
        return storedUser;
      },
    },
  };
}
