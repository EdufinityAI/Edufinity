import { and, desc, eq } from "drizzle-orm";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import type { Pool } from "pg";
import { createPostgresPool } from "../db/connection.js";
import * as schema from "../db/schema.js";
import { courses, type CourseRow } from "../db/schema.js";
import type { CourseDocument } from "../connector/course.schema.js";

export type Course = {
  id: string;
  userId: string;
  sourceType: "learning_request" | "learning_path" | "learning_program";
  learningRequest: string;
  title: string;
  status: "ready";
  document: CourseDocument;
  htmlContent: string;
  fileName: string;
  createdAt: string;
  updatedAt: string;
};

export type CreateCourseInput = Pick<
  Course,
  "userId" | "sourceType" | "learningRequest" | "title" | "document" | "htmlContent" | "fileName"
>;

export class CourseRepository {
  private readonly pool: Pool;
  private readonly db: NodePgDatabase<typeof schema>;

  constructor(databaseUrl: string) {
    this.pool = createPostgresPool(databaseUrl);
    this.db = drizzle({ client: this.pool, schema });
  }

  async createCourse(input: CreateCourseInput): Promise<Course> {
    const [row] = await this.db.insert(courses).values(input).returning();
    return mapCourse(row);
  }

  async getCourse(id: string, userId: string): Promise<Course | null> {
    const rows = await this.db.select().from(courses).where(and(
      eq(courses.id, id),
      eq(courses.userId, userId),
    )).limit(1);
    return rows[0] ? mapCourse(rows[0]) : null;
  }

  async listCourses(userId: string): Promise<Course[]> {
    const rows = await this.db.select().from(courses)
      .where(eq(courses.userId, userId))
      .orderBy(desc(courses.updatedAt));
    return rows.map(mapCourse);
  }

  async updateCourseDocument(
    id: string,
    userId: string,
    document: CourseDocument,
    htmlContent: string,
  ): Promise<Course | null> {
    const [row] = await this.db.update(courses)
      .set({ document, htmlContent, updatedAt: new Date() })
      .where(and(eq(courses.id, id), eq(courses.userId, userId)))
      .returning();
    return row ? mapCourse(row) : null;
  }

  async completeLesson(id: string, userId: string, lessonId: string): Promise<Course | null> {
    const course = await this.getCourse(id, userId);
    if (!course) return null;

    const completedLessonIds = course.document.completedLessonIds ?? [];
    if (completedLessonIds.includes(lessonId)) return course;

    const document: CourseDocument = {
      ...course.document,
      completedLessonIds: [...completedLessonIds, lessonId],
    };
    const [row] = await this.db.update(courses)
      .set({ document, updatedAt: new Date() })
      .where(and(eq(courses.id, id), eq(courses.userId, userId)))
      .returning();
    return row ? mapCourse(row) : null;
  }

  async deleteCoursesForUser(userId: string): Promise<void> {
    await this.db.delete(courses).where(eq(courses.userId, userId));
  }

  async healthCheck(): Promise<{ status: "ok" | "error" | "slow"; responseTimeMs: number; message?: string }> {
    const startTime = Date.now();
    const slowThresholdMs = 1000;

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

function mapCourse(row: CourseRow): Course {
  return {
    id: row.id,
    userId: row.userId,
    sourceType: row.sourceType,
    learningRequest: row.learningRequest,
    title: row.title,
    status: row.status,
    document: {
      ...row.document,
      completedLessonIds: row.document.completedLessonIds ?? [],
    },
    htmlContent: row.htmlContent,
    fileName: row.fileName,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}
