import { Router } from "express";
import { db, tasksTable, habitsTable, habitLogsTable, projectsTable, expensesTable, incomeTable, contactsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

const router = Router();

router.get("/stats/overview", async (req, res) => {
  const today = new Date().toISOString().split("T")[0];

  const [tasks, habits, todayLogs, projects, expenses, incomeEntries, contacts] = await Promise.all([
    db.select().from(tasksTable),
    db.select().from(habitsTable),
    db.select().from(habitLogsTable).where(eq(habitLogsTable.completedDate, today)),
    db.select().from(projectsTable),
    db.select().from(expensesTable),
    db.select().from(incomeTable),
    db.select().from(contactsTable),
  ]);

  const completedTasks = tasks.filter((t) => t.status === "completed");
  const totalXp = tasks.reduce((sum, t) => sum + t.xp, 0);

  const completedTodayHabitIds = new Set(todayLogs.map((l) => l.habitId));
  const completedToday = habits.filter((h) => completedTodayHabitIds.has(h.id)).length;

  const projectMap = new Map<number, { income: number; expenses: number }>();
  for (const e of expenses) {
    const cur = projectMap.get(e.projectId) || { income: 0, expenses: 0 };
    cur.expenses += parseFloat(e.amount);
    projectMap.set(e.projectId, cur);
  }
  for (const i of incomeEntries) {
    const cur = projectMap.get(i.projectId) || { income: 0, expenses: 0 };
    cur.income += parseFloat(i.amount);
    projectMap.set(i.projectId, cur);
  }
  const totalProfit = Array.from(projectMap.values()).reduce((sum, p) => sum + (p.income - p.expenses), 0);

  const now = new Date();
  const needContact = contacts.filter((c) => {
    if (!c.reminderDays || !c.lastContactedAt) return !!c.reminderDays;
    const daysSince = (now.getTime() - new Date(c.lastContactedAt).getTime()) / (1000 * 60 * 60 * 24);
    return daysSince >= c.reminderDays;
  }).length;

  res.json({
    tasks: {
      total: tasks.length,
      completed: completedTasks.length,
      totalXp,
    },
    habits: {
      total: habits.length,
      completedToday,
    },
    projects: {
      total: projects.length,
      totalProfit,
    },
    contacts: {
      total: contacts.length,
      needContact,
    },
  });
});

export default router;
