import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export const CATEGORIES = ["plumbing", "electrical", "medical", "transport", "safety", "tech", "other"] as const;
export const URGENCY_LEVELS = ["low", "medium", "high", "critical"] as const;
export const STATUSES = ["open", "in-progress", "resolved"] as const;

export const issues = pgTable("issues", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description").notNull(),
  category: text("category").notNull(),
  location: text("location").notNull(),
  urgency: text("urgency").notNull(),
  status: text("status").notNull().default("open"),
  authorName: text("author_name").notNull(),
  imageData: text("image_data"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertIssueSchema = createInsertSchema(issues).omit({
  id: true,
  createdAt: true,
  status: true,
}).extend({
  category: z.enum(CATEGORIES),
  urgency: z.enum(URGENCY_LEVELS),
  title: z.string().min(5, "Title must be at least 5 characters"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  location: z.string().min(2, "Please enter your location"),
  authorName: z.string().min(2, "Please enter your name"),
  imageData: z.string().nullable().optional(),
});

export type InsertIssue = z.infer<typeof insertIssueSchema>;
export type Issue = typeof issues.$inferSelect;

export const responses = pgTable("responses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  issueId: varchar("issue_id").notNull(),
  message: text("message").notNull(),
  helperName: text("helper_name").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertResponseSchema = createInsertSchema(responses).omit({
  id: true,
  createdAt: true,
}).extend({
  message: z.string().min(5, "Response must be at least 5 characters"),
  helperName: z.string().min(2, "Please enter your name"),
});

export type InsertResponse = z.infer<typeof insertResponseSchema>;
export type Response = typeof responses.$inferSelect;
