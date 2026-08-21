import { and, desc, eq, lt, max } from "drizzle-orm";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { createPostgresPool } from "../db/connection.js";
import * as schema from "../db/schema.js";
import { discussionMessages, discussions, type DiscussionRow, type MessageRole, type MessageRow } from "../db/schema.js";
import type { AiResponse } from "../llm/index.js";

export type Message = { id: string; role: MessageRole; content: string; options: AiResponse["options"]; selectedOptionId: string | null; createdAt: string };
export type Discussion = { id: string; userId: string; title: string | null; learningGoal: string | null; createdAt: string; updatedAt: string };
export type AddMessageInput = {
  role: MessageRole;
  content: string;
  options?: AiResponse["options"];
  provider?: string;
  model?: string;
  selectedOptionId?: string;
};

export class DiscussionRepository {
  private readonly pool: Pool;
  private readonly db: NodePgDatabase<typeof schema>;

  constructor(databaseUrl: string) {
    this.pool = createPostgresPool(databaseUrl);
    this.db = drizzle({ client: this.pool, schema });
  }

  async createDiscussion(userId: string, initialMessage: string): Promise<Discussion> {
    const [row] = await this.db.insert(discussions).values({
      userId,
      title: initialMessage.slice(0, 120),
      learningGoal: initialMessage,
    }).returning();
    return mapDiscussion(row);
  }

  async getDiscussion(id: string, userId: string): Promise<Discussion | null> {
    const rows = await this.db.select().from(discussions).where(and(
      eq(discussions.id, id),
      eq(discussions.userId, userId),
      eq(discussions.status, "active"),
    )).limit(1);
    return rows[0] ? mapDiscussion(rows[0]) : null;
  }

  async listDiscussions(userId: string, limit: number, cursor?: string): Promise<Discussion[]> {
    const rows = await this.db.select().from(discussions).where(and(
      eq(discussions.userId, userId),
      eq(discussions.status, "active"),
      cursor ? lt(discussions.updatedAt, new Date(cursor)) : undefined,
    )).orderBy(desc(discussions.updatedAt)).limit(limit);
    return rows.map(mapDiscussion);
  }

  async addMessage(discussionId: string, message: AddMessageInput): Promise<Message> {
    return this.db.transaction(async (transaction) => {
      // Updating the parent locks this discussion row until commit, serializing
      // sequence allocation without a database-wide lock.
      const [touchedDiscussion] = await transaction.update(discussions)
        .set({ updatedAt: new Date() })
        .where(eq(discussions.id, discussionId))
        .returning({ id: discussions.id });
      if (!touchedDiscussion) throw new Error("Discussion not found while adding a message");

      const [currentSequence] = await transaction.select({ value: max(discussionMessages.sequenceNumber) })
        .from(discussionMessages)
        .where(eq(discussionMessages.discussionId, discussionId));
      const sequenceNumber = Number(currentSequence?.value ?? 0) + 1;

      const [row] = await transaction.insert(discussionMessages).values({
        discussionId,
        sequenceNumber,
        role: message.role,
        content: message.content,
        selectableOptions: message.options ?? [],
        selectedOptionId: message.selectedOptionId,
        provider: message.provider,
        model: message.model,
      }).returning();
      return mapMessage(row);
    });
  }

  async getHistory(discussionId: string, limit = 40): Promise<Message[]> {
    const rows = await this.db.select().from(discussionMessages)
      .where(eq(discussionMessages.discussionId, discussionId))
      .orderBy(desc(discussionMessages.sequenceNumber))
      .limit(limit);
    return rows.reverse().map(mapMessage);
  }

  async deleteDiscussionsForUser(userId: string): Promise<void> {
    await this.db.delete(discussions).where(eq(discussions.userId, userId));
  }

  async healthCheck(): Promise<{ status: "ok" | "error" | "slow"; responseTimeMs: number; message?: string }> {
    const startTime = Date.now();
    const slowThresholdMs = 1000; // Consider >1s as slow

    try {
      await this.pool.query("SELECT 1");
      const responseTimeMs = Date.now() - startTime;
      const status = responseTimeMs > slowThresholdMs ? "slow" : "ok";
      const message = status === "slow" ? `Database responded in ${responseTimeMs}ms (slow)` : undefined;
      return { status, responseTimeMs, message };
    } catch (error) {
      const responseTimeMs = Date.now() - startTime;
      return {
        status: "error",
        responseTimeMs,
        message: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  async warmupDatabase(): Promise<void> {
    // For serverless databases (e.g., Neon with scale-to-zero), wake up by establishing connections
    // Create a temporary connection to ensure the database compute is spun up
    const client = await this.pool.connect();
    try {
      await client.query("SELECT 1");
    } finally {
      client.release();
    }
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}

function mapDiscussion(row: DiscussionRow): Discussion {
  return { id: row.id, userId: row.userId, title: row.title, learningGoal: row.learningGoal, createdAt: row.createdAt.toISOString(), updatedAt: row.updatedAt.toISOString() };
}
function mapMessage(row: MessageRow): Message {
  return { id: row.id, role: row.role, content: row.content, options: row.selectableOptions, selectedOptionId: row.selectedOptionId, createdAt: row.createdAt.toISOString() };
}
