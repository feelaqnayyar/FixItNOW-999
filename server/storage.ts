import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { eq, desc } from "drizzle-orm";
import {
  users, issues, responses,
  type User, type InsertUser,
  type Issue, type InsertIssue,
  type Response, type InsertResponse,
} from "@shared/schema";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
export const db = drizzle(pool);

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  getIssues(): Promise<Issue[]>;
  getIssuesByUser(userId: string): Promise<Issue[]>;
  getIssue(id: string): Promise<Issue | undefined>;
  createIssue(issue: InsertIssue, authorId?: string): Promise<Issue>;
  updateIssueStatus(id: string, status: string): Promise<Issue | undefined>;

  getResponses(issueId: string): Promise<Response[]>;
  createResponse(response: InsertResponse, helperId?: string): Promise<Response>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async getIssues(): Promise<Issue[]> {
    return db.select().from(issues).orderBy(desc(issues.createdAt));
  }

  async getIssuesByUser(userId: string): Promise<Issue[]> {
    return db.select().from(issues).where(eq(issues.authorId, userId)).orderBy(desc(issues.createdAt));
  }

  async getIssue(id: string): Promise<Issue | undefined> {
    const [issue] = await db.select().from(issues).where(eq(issues.id, id));
    return issue;
  }

  async createIssue(insertIssue: InsertIssue, authorId?: string): Promise<Issue> {
    const [issue] = await db
      .insert(issues)
      .values({ ...insertIssue, authorId: authorId ?? null })
      .returning();
    return issue;
  }

  async updateIssueStatus(id: string, status: string): Promise<Issue | undefined> {
    const [issue] = await db
      .update(issues)
      .set({ status })
      .where(eq(issues.id, id))
      .returning();
    return issue;
  }

  async getResponses(issueId: string): Promise<Response[]> {
    return db.select().from(responses).where(eq(responses.issueId, issueId)).orderBy(responses.createdAt);
  }

  async createResponse(insertResponse: InsertResponse, helperId?: string): Promise<Response> {
    const [response] = await db
      .insert(responses)
      .values({ ...insertResponse, helperId: helperId ?? null })
      .returning();
    return response;
  }
}

export const storage = new DatabaseStorage();
