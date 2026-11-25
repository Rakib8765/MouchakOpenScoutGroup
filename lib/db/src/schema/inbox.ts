import { pgTable, text, jsonb, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const inboxTable = pgTable("submission_inbox", {
  id: text("id").primaryKey(),
  type: text("type").notNull(),
  data: jsonb("data").$type<Record<string, unknown>>().notNull(),
  status: text("status").notNull().default("unread"),
  emailStatus: text("email_status").notNull().default("pending"),
  gmailMessageId: text("gmail_message_id"),
  requestId: text("request_id").unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
export const insertInboxSchema = createInsertSchema(inboxTable);
export type InsertInbox = z.infer<typeof insertInboxSchema>;
