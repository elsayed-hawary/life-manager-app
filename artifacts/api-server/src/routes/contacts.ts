import { Router } from "express";
import { db, contactsTable, interactionsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { z } from "zod";

const router = Router();

const createContactBody = z.object({
  name: z.string().min(1),
  relationshipType: z.enum(["family", "friend", "colleague", "mentor", "partner", "other"]),
  phone: z.string().optional(),
  notes: z.string().optional(),
  reminderDays: z.number().int().positive().optional(),
});

const updateContactBody = z.object({
  name: z.string().optional(),
  relationshipType: z.enum(["family", "friend", "colleague", "mentor", "partner", "other"]).optional(),
  phone: z.string().optional(),
  notes: z.string().optional(),
  reminderDays: z.number().int().positive().optional(),
  lastContactedAt: z.string().optional(),
});

const createInteractionBody = z.object({
  notes: z.string().optional(),
  date: z.string().optional(),
});

router.get("/contacts", async (req, res) => {
  const contacts = await db.select().from(contactsTable).orderBy(contactsTable.name);
  res.json(contacts);
});

router.post("/contacts", async (req, res) => {
  const body = createContactBody.parse(req.body);
  const [contact] = await db.insert(contactsTable).values({
    name: body.name,
    relationshipType: body.relationshipType,
    phone: body.phone,
    notes: body.notes,
    reminderDays: body.reminderDays,
  }).returning();
  res.status(201).json(contact);
});

router.get("/contacts/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const [contact] = await db.select().from(contactsTable).where(eq(contactsTable.id, id));
  if (!contact) return res.status(404).json({ error: "Contact not found" });

  const interactions = await db.select().from(interactionsTable)
    .where(eq(interactionsTable.contactId, id))
    .orderBy(interactionsTable.date);

  res.json({ ...contact, interactions });
});

router.put("/contacts/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const body = updateContactBody.parse(req.body);

  const updates: Partial<typeof contactsTable.$inferInsert> = {};
  if (body.name !== undefined) updates.name = body.name;
  if (body.relationshipType !== undefined) updates.relationshipType = body.relationshipType;
  if (body.phone !== undefined) updates.phone = body.phone;
  if (body.notes !== undefined) updates.notes = body.notes;
  if (body.reminderDays !== undefined) updates.reminderDays = body.reminderDays;
  if (body.lastContactedAt !== undefined) updates.lastContactedAt = new Date(body.lastContactedAt);

  const [contact] = await db.update(contactsTable).set(updates).where(eq(contactsTable.id, id)).returning();
  if (!contact) return res.status(404).json({ error: "Contact not found" });
  res.json(contact);
});

router.delete("/contacts/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(contactsTable).where(eq(contactsTable.id, id));
  res.status(204).end();
});

router.post("/contacts/:contactId/interactions", async (req, res) => {
  const contactId = parseInt(req.params.contactId);
  const body = createInteractionBody.parse(req.body);

  const now = body.date ? new Date(body.date) : new Date();

  const [interaction] = await db.insert(interactionsTable).values({
    contactId,
    notes: body.notes,
    date: now,
  }).returning();

  await db.update(contactsTable).set({ lastContactedAt: now }).where(eq(contactsTable.id, contactId));

  res.status(201).json(interaction);
});

export default router;
