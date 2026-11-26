import { pgTable, text, jsonb, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const contentRecordsTable = pgTable("content_records", {
  id: text("id").primaryKey(),
  kind: text("kind").notNull(),
  data: jsonb("data").$type<Record<string, unknown>>().notNull(),
  published: boolean("published").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
export const insertContentRecordSchema = createInsertSchema(contentRecordsTable);
export type InsertContentRecord = z.infer<typeof insertContentRecordSchema>;

export const siteSettingsTable = pgTable("site_settings", {
  id: text("id").primaryKey(),
  data: jsonb("data").$type<Record<string, unknown>>().notNull(),
});
export const insertSiteSettingsSchema = createInsertSchema(siteSettingsTable);
export type InsertSiteSettings = z.infer<typeof insertSiteSettingsSchema>;

export const adminAccessTable = pgTable("admin_access", {
  email: text("email").primaryKey(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
export const insertAdminAccessSchema = createInsertSchema(adminAccessTable);
export type InsertAdminAccess = z.infer<typeof insertAdminAccessSchema>;

export const adminCodeTable = pgTable("admin_code", {
  id: text("id").primaryKey(),
  codeHash: text("code_hash").notNull(),
  tokenHash: text("token_hash"),
  tokenExpiresAt: timestamp("token_expires_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
export const insertAdminCodeSchema = createInsertSchema(adminCodeTable);
export type InsertAdminCode = z.infer<typeof insertAdminCodeSchema>;
