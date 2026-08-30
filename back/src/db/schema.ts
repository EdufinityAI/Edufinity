import { bigint, boolean, index, jsonb, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import type { CourseDocument } from "../connector/course.schema.js";
import type { AiResponse } from "../llm/index.js";

export type MessageRole = "user" | "assistant";

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  clerkUserId: text("clerk_user_id").notNull().unique(),
  primaryEmail: text("primary_email"),
  firstName: text("first_name"),
  lastName: text("last_name"),
  username: text("username"),
  imageUrl: text("image_url"),
  banned: boolean("banned").notNull().default(false),
  locked: boolean("locked").notNull().default(false),
  clerkCreatedAt: timestamp("clerk_created_at", { withTimezone: true }).notNull(),
  clerkUpdatedAt: timestamp("clerk_updated_at", { withTimezone: true }).notNull(),
  lastSignInAt: timestamp("last_sign_in_at", { withTimezone: true }),
  lastSyncedAt: timestamp("last_synced_at", { withTimezone: true }).defaultNow().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  index("users_primary_email_idx").on(table.primaryEmail),
]);

export const discussions = pgTable("discussions", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull(),
  title: text("title"),
  status: text("status").notNull().default("active"),
  learningGoal: text("learning_goal"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  index("discussions_user_updated_idx").on(table.userId, table.updatedAt),
]);

export const discussionMessages = pgTable("discussion_messages", {
  id: uuid("id").defaultRandom().primaryKey(),
  discussionId: uuid("discussion_id").notNull().references(() => discussions.id, { onDelete: "cascade" }),
  sequenceNumber: bigint("sequence_number", { mode: "number" }).notNull(),
  role: text("role").$type<MessageRole>().notNull(),
  content: text("content").notNull(),
  selectableOptions: jsonb("selectable_options").$type<AiResponse["options"]>().notNull().default([]),
  selectedOptionId: text("selected_option_id"),
  provider: text("provider"),
  model: text("model"),
  promptTokens: bigint("prompt_tokens", { mode: "number" }),
  completionTokens: bigint("completion_tokens", { mode: "number" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  unique("discussion_messages_discussion_id_sequence_number_key").on(table.discussionId, table.sequenceNumber),
  index("discussion_messages_discussion_sequence_idx").on(table.discussionId, table.sequenceNumber),
  index("discussion_messages_selected_option_idx").on(table.selectedOptionId),
]);

export const courses = pgTable("courses", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull(),
  sourceType: text("source_type").$type<"learning_request" | "learning_path" | "learning_program">().notNull(),
  learningRequest: text("learning_request").notNull(),
  title: text("title").notNull(),
  status: text("status").$type<"ready">().notNull().default("ready"),
  document: jsonb("document").$type<CourseDocument>().notNull(),
  htmlContent: text("html_content").notNull(),
  fileName: text("file_name").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  index("courses_user_created_idx").on(table.userId, table.createdAt),
]);

export type DiscussionRow = typeof discussions.$inferSelect;
export type MessageRow = typeof discussionMessages.$inferSelect;
export type CourseRow = typeof courses.$inferSelect;
export type UserRow = typeof users.$inferSelect;
