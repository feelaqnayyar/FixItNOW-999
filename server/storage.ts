import { type User, type InsertUser, type Issue, type InsertIssue, type Response, type InsertResponse } from "@shared/schema";
import { randomUUID } from "crypto";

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

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private issues: Map<string, Issue>;
  private responses: Map<string, Response>;

  constructor() {
    this.users = new Map();
    this.issues = new Map();
    this.responses = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find((u) => u.username === username);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async getIssues(): Promise<Issue[]> {
    return Array.from(this.issues.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async getIssuesByUser(userId: string): Promise<Issue[]> {
    return Array.from(this.issues.values())
      .filter((i) => i.authorId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async getIssue(id: string): Promise<Issue | undefined> {
    return this.issues.get(id);
  }

  async createIssue(insertIssue: InsertIssue, authorId?: string): Promise<Issue> {
    const id = randomUUID();
    const issue: Issue = {
      ...insertIssue,
      id,
      status: "open",
      authorId: authorId ?? null,
      imageData: insertIssue.imageData ?? null,
      createdAt: new Date(),
    };
    this.issues.set(id, issue);
    return issue;
  }

  async updateIssueStatus(id: string, status: string): Promise<Issue | undefined> {
    const issue = this.issues.get(id);
    if (!issue) return undefined;
    const updated = { ...issue, status };
    this.issues.set(id, updated);
    return updated;
  }

  async getResponses(issueId: string): Promise<Response[]> {
    return Array.from(this.responses.values())
      .filter((r) => r.issueId === issueId)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }

  async createResponse(insertResponse: InsertResponse, helperId?: string): Promise<Response> {
    const id = randomUUID();
    const response: Response = {
      ...insertResponse,
      id,
      helperId: helperId ?? null,
      createdAt: new Date(),
    };
    this.responses.set(id, response);
    return response;
  }
}

export const storage = new MemStorage();
