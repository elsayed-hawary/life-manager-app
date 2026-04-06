import { Router } from "express";
import { db, tasksTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";

const router = Router();

const createTaskBody = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  benefit: z.string().optional(),
  type: z.enum(["video", "reading", "writing", "practice"]),
});

const updateTaskBody = z.object({
  title: z.string().optional(),
  description: z.string().optional(),
  benefit: z.string().optional(),
  type: z.enum(["video", "reading", "writing", "practice"]).optional(),
  status: z.enum(["pending", "completed"]).optional(),
  actualResult: z.string().optional(),
  whatLearned: z.string().optional(),
  notes: z.string().optional(),
});

router.get("/tasks/stats", async (req, res) => {
  const tasks = await db.select().from(tasksTable);
  const completed = tasks.filter((t) => t.status === "completed");
  const totalXp = tasks.reduce((sum, t) => sum + t.xp, 0);

  const byType = (["video", "reading", "writing", "practice"] as const).map((type) => {
    const ofType = tasks.filter((t) => t.type === type);
    return {
      type,
      count: ofType.length,
      completed: ofType.filter((t) => t.status === "completed").length,
    };
  });

  res.json({
    total: tasks.length,
    completed: completed.length,
    pending: tasks.filter((t) => t.status === "pending").length,
    completionRate: tasks.length ? (completed.length / tasks.length) * 100 : 0,
    totalXp,
    byType,
  });
});

router.get("/tasks", async (req, res) => {
  const { status = "all" } = req.query as { status?: string };
  let tasks = await db.select().from(tasksTable).orderBy(tasksTable.createdAt);
  if (status === "pending") tasks = tasks.filter((t) => t.status === "pending");
  if (status === "completed") tasks = tasks.filter((t) => t.status === "completed");
  res.json(tasks);
});

router.post("/tasks", async (req, res) => {
  const body = createTaskBody.parse(req.body);
  const [task] = await db.insert(tasksTable).values({
    title: body.title,
    description: body.description,
    benefit: body.benefit,
    type: body.type,
    status: "pending",
    xp: 0,
  }).returning();
  res.status(201).json(task);
});

router.get("/tasks/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const [task] = await db.select().from(tasksTable).where(eq(tasksTable.id, id));
  if (!task) return res.status(404).json({ error: "Task not found" });
  res.json(task);
});

router.put("/tasks/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const body = updateTaskBody.parse(req.body);

  const updates: Partial<typeof tasksTable.$inferInsert> = {};
  if (body.title !== undefined) updates.title = body.title;
  if (body.description !== undefined) updates.description = body.description;
  if (body.benefit !== undefined) updates.benefit = body.benefit;
  if (body.type !== undefined) updates.type = body.type;
  if (body.status !== undefined) updates.status = body.status;
  if (body.actualResult !== undefined) updates.actualResult = body.actualResult;
  if (body.whatLearned !== undefined) updates.whatLearned = body.whatLearned;
  if (body.notes !== undefined) updates.notes = body.notes;

  if (body.status === "completed") {
    updates.completedAt = new Date();
    updates.xp = 10;
  }

  const [task] = await db.update(tasksTable).set(updates).where(eq(tasksTable.id, id)).returning();
  if (!task) return res.status(404).json({ error: "Task not found" });
  res.json(task);
});

router.delete("/tasks/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(tasksTable).where(eq(tasksTable.id, id));
  res.status(204).end();
});

export default router;
