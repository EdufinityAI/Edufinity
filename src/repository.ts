import { neon } from "@neondatabase/serverless";
import type { AiResponse } from "./llm.js";

type Role = "user" | "assistant";
export type Message = { id: string; role: Role; content: string; options: AiResponse["options"]; createdAt: string };
export type Discussion = { id: string; userId: string; title: string | null; learningGoal: string | null; createdAt: string; updatedAt: string };

export class DiscussionRepository {
  private readonly sql;
  constructor(databaseUrl: string) { this.sql = neon(databaseUrl); }

  async createDiscussion(userId: string, initialMessage: string): Promise<Discussion> {
    const [row] = await this.sql`
      INSERT INTO discussions (user_id, title, learning_goal)
      VALUES (${userId}, ${initialMessage.slice(0, 120)}, ${initialMessage})
      RETURNING id, user_id, title, learning_goal, created_at, updated_at`;
    return mapDiscussion(row);
  }

  async getDiscussion(id: string, userId: string): Promise<Discussion | null> {
    const rows = await this.sql`SELECT id, user_id, title, learning_goal, created_at, updated_at FROM discussions WHERE id = ${id} AND user_id = ${userId} AND status = 'active'`;
    return rows[0] ? mapDiscussion(rows[0]) : null;
  }

  async listDiscussions(userId: string, limit: number, cursor?: string): Promise<Discussion[]> {
    const rows = cursor
      ? await this.sql`SELECT id, user_id, title, learning_goal, created_at, updated_at FROM discussions WHERE user_id = ${userId} AND status = 'active' AND updated_at < ${cursor}::timestamptz ORDER BY updated_at DESC LIMIT ${limit}`
      : await this.sql`SELECT id, user_id, title, learning_goal, created_at, updated_at FROM discussions WHERE user_id = ${userId} AND status = 'active' ORDER BY updated_at DESC LIMIT ${limit}`;
    return rows.map(mapDiscussion);
  }

  async addMessage(discussionId: string, role: Role, content: string, options: AiResponse["options"] = [], provider?: string, model?: string): Promise<Message> {
    // The advisory lock serializes concurrent writers for one discussion without a global lock.
    // Both commands run in one database transaction; the second command gets the next sequence.
    const [, rows] = await this.sql.transaction([
      this.sql`SELECT pg_advisory_xact_lock(hashtext(${discussionId}))`,
      this.sql`WITH touched AS (
          UPDATE discussions SET updated_at = now() WHERE id = ${discussionId} RETURNING id
        ), next_sequence AS (
          SELECT COALESCE(MAX(sequence_number), 0) + 1 AS next
          FROM discussion_messages WHERE discussion_id = (SELECT id FROM touched)
        )
        INSERT INTO discussion_messages (discussion_id, sequence_number, role, content, selectable_options, provider, model)
        SELECT ${discussionId}, next, ${role}, ${content}, ${JSON.stringify(options)}::jsonb, ${provider ?? null}, ${model ??null}
        FROM next_sequence
        RETURNING id, role, content, selectable_options, created_at`,
    ]);
    return mapMessage(rows[0]);
  }

  async getHistory(discussionId: string, limit = 40): Promise<Message[]> {
    const rows = await this.sql`SELECT id, role, content, selectable_options, created_at FROM (
      SELECT id, role, content, selectable_options, created_at, sequence_number
      FROM discussion_messages
      WHERE discussion_id = ${discussionId}
      ORDER BY sequence_number DESC
      LIMIT ${limit}
    ) recent_messages ORDER BY sequence_number ASC`;
    return rows.map(mapMessage);
  }
}

function mapDiscussion(row: any): Discussion {
  return { id: row.id, userId: row.user_id, title: row.title, learningGoal: row.learning_goal, createdAt: row.created_at, updatedAt: row.updated_at };
}
function mapMessage(row: any): Message {
  return { id: row.id, role: row.role, content: row.content, options: typeof row.selectable_options === "string" ? JSON.parse(row.selectable_options) : row.selectable_options, createdAt: row.created_at };
}
