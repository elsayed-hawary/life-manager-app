import { Router } from "express";
import { db, projectsTable, expensesTable, incomeTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";

const router = Router();

const createProjectBody = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  status: z.enum(["active", "paused", "completed"]).optional().default("active"),
});

const updateProjectBody = z.object({
  name: z.string().optional(),
  description: z.string().optional(),
  status: z.enum(["active", "paused", "completed"]).optional(),
});

const createExpenseBody = z.object({
  name: z.string().min(1),
  category: z.enum(["operations", "marketing", "salaries", "tools", "shipping", "other"]),
  amount: z.number().positive(),
  date: z.string(),
  notes: z.string().optional(),
});

const createIncomeBody = z.object({
  name: z.string().min(1),
  amount: z.number().positive(),
  date: z.string(),
  notes: z.string().optional(),
});

async function getProjectSummary(projectId: number) {
  const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, projectId));
  if (!project) return null;

  const expenses = await db.select().from(expensesTable).where(eq(expensesTable.projectId, projectId));
  const incomeEntries = await db.select().from(incomeTable).where(eq(incomeTable.projectId, projectId));

  const totalExpenses = expenses.reduce((sum, e) => sum + parseFloat(e.amount), 0);
  const totalIncome = incomeEntries.reduce((sum, i) => sum + parseFloat(i.amount), 0);
  const profit = totalIncome - totalExpenses;

  const categoryMap = new Map<string, number>();
  for (const e of expenses) {
    categoryMap.set(e.category, (categoryMap.get(e.category) || 0) + parseFloat(e.amount));
  }
  const expensesByCategory = Array.from(categoryMap.entries()).map(([category, total]) => ({ category, total }));

  return {
    ...project,
    totalExpenses,
    totalIncome,
    profit,
    expenses,
    incomeEntries,
    expensesByCategory,
  };
}

router.get("/projects", async (req, res) => {
  const projects = await db.select().from(projectsTable).orderBy(projectsTable.createdAt);
  const result = await Promise.all(projects.map(async (p) => {
    const expenses = await db.select().from(expensesTable).where(eq(expensesTable.projectId, p.id));
    const incomeEntries = await db.select().from(incomeTable).where(eq(incomeTable.projectId, p.id));
    const totalExpenses = expenses.reduce((sum, e) => sum + parseFloat(e.amount), 0);
    const totalIncome = incomeEntries.reduce((sum, i) => sum + parseFloat(i.amount), 0);
    return { ...p, totalExpenses, totalIncome, profit: totalIncome - totalExpenses };
  }));
  res.json(result);
});

router.post("/projects", async (req, res) => {
  const body = createProjectBody.parse(req.body);
  const [project] = await db.insert(projectsTable).values({
    name: body.name,
    description: body.description,
    status: body.status ?? "active",
  }).returning();
  res.status(201).json({ ...project, totalExpenses: 0, totalIncome: 0, profit: 0 });
});

router.get("/projects/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const summary = await getProjectSummary(id);
  if (!summary) return res.status(404).json({ error: "Project not found" });
  res.json(summary);
});

router.put("/projects/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const body = updateProjectBody.parse(req.body);

  const updates: Partial<typeof projectsTable.$inferInsert> = {};
  if (body.name !== undefined) updates.name = body.name;
  if (body.description !== undefined) updates.description = body.description;
  if (body.status !== undefined) updates.status = body.status;

  const [project] = await db.update(projectsTable).set(updates).where(eq(projectsTable.id, id)).returning();
  if (!project) return res.status(404).json({ error: "Project not found" });

  const expenses = await db.select().from(expensesTable).where(eq(expensesTable.projectId, id));
  const incomeEntries = await db.select().from(incomeTable).where(eq(incomeTable.projectId, id));
  const totalExpenses = expenses.reduce((sum, e) => sum + parseFloat(e.amount), 0);
  const totalIncome = incomeEntries.reduce((sum, i) => sum + parseFloat(i.amount), 0);

  res.json({ ...project, totalExpenses, totalIncome, profit: totalIncome - totalExpenses });
});

router.delete("/projects/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(projectsTable).where(eq(projectsTable.id, id));
  res.status(204).end();
});

router.get("/projects/:projectId/expenses", async (req, res) => {
  const projectId = parseInt(req.params.projectId);
  const expenses = await db.select().from(expensesTable).where(eq(expensesTable.projectId, projectId));
  res.json(expenses);
});

router.post("/projects/:projectId/expenses", async (req, res) => {
  const projectId = parseInt(req.params.projectId);
  const body = createExpenseBody.parse(req.body);
  const [expense] = await db.insert(expensesTable).values({
    projectId,
    name: body.name,
    category: body.category,
    amount: String(body.amount),
    date: body.date,
    notes: body.notes,
  }).returning();
  res.status(201).json(expense);
});

router.delete("/projects/:projectId/expenses/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(expensesTable).where(eq(expensesTable.id, id));
  res.status(204).end();
});

router.get("/projects/:projectId/income", async (req, res) => {
  const projectId = parseInt(req.params.projectId);
  const income = await db.select().from(incomeTable).where(eq(incomeTable.projectId, projectId));
  res.json(income);
});

router.post("/projects/:projectId/income", async (req, res) => {
  const projectId = parseInt(req.params.projectId);
  const body = createIncomeBody.parse(req.body);
  const [entry] = await db.insert(incomeTable).values({
    projectId,
    name: body.name,
    amount: String(body.amount),
    date: body.date,
    notes: body.notes,
  }).returning();
  res.status(201).json(entry);
});

router.delete("/projects/:projectId/income/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(incomeTable).where(eq(incomeTable.id, id));
  res.status(204).end();
});

export default router;
