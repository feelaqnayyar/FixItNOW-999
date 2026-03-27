import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertIssueSchema, insertResponseSchema, STATUSES } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  app.get("/api/issues", async (_req, res) => {
    const issues = await storage.getIssues();
    res.json(issues);
  });

  app.get("/api/issues/:id", async (req, res) => {
    const issue = await storage.getIssue(req.params.id);
    if (!issue) return res.status(404).json({ message: "Issue not found" });
    res.json(issue);
  });

  app.post("/api/issues", async (req, res) => {
    const result = insertIssueSchema.safeParse(req.body);
    if (!result.success) return res.status(400).json({ message: result.error.errors[0].message });
    const issue = await storage.createIssue(result.data);
    res.status(201).json(issue);
  });

  app.patch("/api/issues/:id/status", async (req, res) => {
    const result = z.object({ status: z.enum(STATUSES) }).safeParse(req.body);
    if (!result.success) return res.status(400).json({ message: "Invalid status" });
    const issue = await storage.updateIssueStatus(req.params.id, result.data.status);
    if (!issue) return res.status(404).json({ message: "Issue not found" });
    res.json(issue);
  });

  app.get("/api/issues/:id/responses", async (req, res) => {
    const responses = await storage.getResponses(req.params.id);
    res.json(responses);
  });

  app.post("/api/issues/:id/responses", async (req, res) => {
    const issue = await storage.getIssue(req.params.id);
    if (!issue) return res.status(404).json({ message: "Issue not found" });
    const result = insertResponseSchema.safeParse({ ...req.body, issueId: req.params.id });
    if (!result.success) return res.status(400).json({ message: result.error.errors[0].message });
    const response = await storage.createResponse(result.data);
    res.status(201).json(response);
  });

  return httpServer;
}
