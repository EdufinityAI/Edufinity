import { eq } from "drizzle-orm";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import type { Pool } from "pg";
import { createPostgresPool } from "../db/connection.js";
import * as schema from "../db/schema.js";
import { users, type UserRow } from "../db/schema.js";
import type { AppUser, IdentityProfile, UserStore } from "./auth.types.js";

export class UserRepository implements UserStore {
  private readonly pool: Pool;
  private readonly db: NodePgDatabase<typeof schema>;

  constructor(databaseUrl: string) {
    this.pool = createPostgresPool(databaseUrl);
    this.db = drizzle({ client: this.pool, schema });
  }

  async findByClerkUserId(clerkUserId: string): Promise<AppUser | null> {
    const rows = await this.db.select().from(users)
      .where(eq(users.clerkUserId, clerkUserId))
      .limit(1);
    return rows[0] ? mapUser(rows[0]) : null;
  }

  async upsert(profile: IdentityProfile): Promise<AppUser> {
    const now = new Date();
    const [row] = await this.db.insert(users).values({
      ...profile,
      lastSyncedAt: now,
      updatedAt: now,
    }).onConflictDoUpdate({
      target: users.clerkUserId,
      set: {
        primaryEmail: profile.primaryEmail,
        firstName: profile.firstName,
        lastName: profile.lastName,
        username: profile.username,
        imageUrl: profile.imageUrl,
        banned: profile.banned,
        locked: profile.locked,
        clerkCreatedAt: profile.clerkCreatedAt,
        clerkUpdatedAt: profile.clerkUpdatedAt,
        lastSignInAt: profile.lastSignInAt,
        lastSyncedAt: now,
        updatedAt: now,
      },
    }).returning();

    if (!row) throw new Error("User synchronization did not return a user");
    return mapUser(row);
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}

function mapUser(row: UserRow): AppUser {
  return {
    id: row.id,
    clerkUserId: row.clerkUserId,
    primaryEmail: row.primaryEmail,
    firstName: row.firstName,
    lastName: row.lastName,
    username: row.username,
    imageUrl: row.imageUrl,
    banned: row.banned,
    locked: row.locked,
    clerkCreatedAt: row.clerkCreatedAt,
    clerkUpdatedAt: row.clerkUpdatedAt,
    lastSignInAt: row.lastSignInAt,
    lastSyncedAt: row.lastSyncedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}
