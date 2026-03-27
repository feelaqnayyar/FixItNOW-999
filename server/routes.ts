import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertIssueSchema, insertResponseSchema, insertUserSchema, STATUSES } from "@shared/schema";
import { hashPassword, requireAuth } from "./auth";
import { z } from "zod";
import passport from "passport";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  app.post("/api/register", async (req, res) => {
    const result = insertUserSchema.safeParse(req.body);
    if (!result.success) return res.status(400).json({ message: result.error.errors[0].message });
    const existing = await storage.getUserByUsername(result.data.username);
    if (existing) return res.status(400).json({ message: "Username already taken" });
    const user = await storage.createUser({
      ...result.data,
      password: await hashPassword(result.data.password),
    });
    req.login(user, (err) => {
      if (err) return res.status(500).json({ message: "Login failed after register" });
      const { password: _, ...safeUser } = user;
      res.status(201).json(safeUser);
    });
  });

  app.post("/api/login", (req, res, next) => {
    passport.authenticate("local", (err: any, user: any, info: any) => {
      if (err) return next(err);
      if (!user) return res.status(401).json({ message: info?.message || "Invalid credentials" });
      req.login(user, (err) => {
        if (err) return next(err);
        const { password: _, ...safeUser } = user;
        res.json(safeUser);
      });
    })(req, res, next);
  });

  app.post("/api/logout", (req, res) => {
    req.logout(() => res.json({ ok: true }));
  });

  app.get("/api/user", (req, res) => {
    if (!req.user) return res.status(401).json({ message: "Not authenticated" });
    const { password: _, ...safeUser } = req.user;
    res.json(safeUser);
  });

  app.get("/api/issues", async (_req, res) => {
    const issues = await storage.getIssues();
    res.json(issues);
  });

  app.get("/api/issues/mine", requireAuth, async (req, res) => {
    const issues = await storage.getIssuesByUser(req.user!.id);
    res.json(issues);
  });

  app.get("/api/issues/:id", async (req, res) => {
    const issue = await storage.getIssue(req.params.id);
    if (!issue) return res.status(404).json({ message: "Issue not found" });
    res.json(issue);
  });

  app.post("/api/issues", requireAuth, async (req, res) => {
    const result = insertIssueSchema.safeParse(req.body);
    if (!result.success) return res.status(400).json({ message: result.error.errors[0].message });
    const issue = await storage.createIssue(result.data, req.user!.id);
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

  app.post("/api/issues/:id/responses", requireAuth, async (req, res) => {
    const issue = await storage.getIssue(req.params.id);
    if (!issue) return res.status(404).json({ message: "Issue not found" });
    const result = insertResponseSchema.safeParse({ ...req.body, issueId: req.params.id });
    if (!result.success) return res.status(400).json({ message: result.error.errors[0].message });
    const response = await storage.createResponse(result.data, req.user!.id);
    res.status(201).json(response);
  });

  return httpServer;
}
