import { Router } from "express";
import { db, habitsTable, habitLogsTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
import { z } from "zod";

const router = Router();

const createHabitBody = z.object({
  name: z.string().min(1),
  category: z.enum(["hygiene", "exercise", "sleep", "nutrition", "mental"]),
});

const updateHabitBody = z.object({
  name: z.string().optional(),
  category: z.enum(["hygiene", "exercise", "sleep", "nutrition", "mental"]).optional(),
  completedToday: z.boolean().optional(),
});

function getTodayDate() {
  return new Date().toISOString().split("T")[0];
}

async function getHabitsWithToday() {
  const today = getTodayDate();
  const habits = await db.select().from(habitsTable).orderBy(habitsTable.createdAt);
  const todayLogs = await db.select().from(habitLogsTable)
    .where(eq(habitLogsTable.completedDate, today));

  const completedIds = new Set(todayLogs.map((l) => l.habitId));

  return habits.map((h) => ({
    ...h,
    completedToday: completedIds.has(h.id),
  }));
}

router.get("/habits/today", async (req, res) => {
  const habits = await getHabitsWithToday();
  const completed = habits.filter((h) => h.completedToday).length;
  res.json({
    date: getTodayDate(),
    completed,
    total: habits.length,
    percentage: habits.length ? (completed / habits.length) * 100 : 0,
    habits,
  });
});

router.get("/habits", async (req, res) => {
  const habits = await getHabitsWithToday();
  res.json(habits);
});

router.post("/habits", async (req, res) => {
  const body = createHabitBody.parse(req.body);
  const [habit] = await db.insert(habitsTable).values({
    name: body.name,
    category: body.category,
    streak: 0,
    totalCompleted: 0,
  }).returning();

  res.status(201).json({ ...habit, completedToday: false });
});

router.put("/habits/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const body = updateHabitBody.parse(req.body);

  const today = getTodayDate();

  if (body.completedToday !== undefined) {
    const [existing] = await db.select().from(habitLogsTable)
      .where(and(eq(habitLogsTable.habitId, id), eq(habitLogsTable.completedDate, today)));

    if (body.completedToday && !existing) {
      await db.insert(habitLogsTable).values({ habitId: id, completedDate: today });
      await db.update(habitsTable).set({
        totalCompleted: sql`${habitsTable.totalCompleted} + 1`,
        streak: sql`${habitsTable.streak} + 1`,
      }).where(eq(habitsTable.id, id));
    } else if (!body.completedToday && existing) {
      await db.delete(habitLogsTable).where(eq(habitLogsTable.id, existing.id));
      await db.update(habitsTable).set({
        totalCompleted: sql`GREATEST(${habitsTable.totalCompleted} - 1, 0)`,
        streak: sql`GREATEST(${habitsTable.streak} - 1, 0)`,
      }).where(eq(habitsTable.id, id));
    }
  }

  const updates: Partial<typeof habitsTable.$inferInsert> = {};
  if (body.name !== undefined) updates.name = body.name;
  if (body.category !== undefined) updates.category = body.category;

  let habit;
  if (Object.keys(updates).length > 0) {
    [habit] = await db.update(habitsTable).set(updates).where(eq(habitsTable.id, id)).returning();
  } else {
    [habit] = await db.select().from(habitsTable).where(eq(habitsTable.id, id));
  }

  if (!habit) return res.status(404).json({ error: "Habit not found" });

  const [log] = await db.select().from(habitLogsTable)
    .where(and(eq(habitLogsTable.habitId, id), eq(habitLogsTable.completedDate, today)));

  res.json({ ...habit, completedToday: !!log });
});

router.delete("/habits/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(habitsTable).where(eq(habitsTable.id, id));
  res.status(204).end();
});

export default router;
