import { pgTable, serial, text, integer, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const relationshipTypeEnum = pgEnum("relationship_type", ["family", "friend", "colleague", "mentor", "partner", "other"]);

export const contactsTable = pgTable("contacts", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  relationshipType: relationshipTypeEnum("relationship_type").notNull(),
  phone: text("phone"),
  notes: text("notes"),
  lastContactedAt: timestamp("last_contacted_at"),
  reminderDays: integer("reminder_days"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const interactionsTable = pgTable("interactions", {
  id: serial("id").primaryKey(),
  contactId: integer("contact_id").notNull().references(() => contactsTable.id, { onDelete: "cascade" }),
  notes: text("notes"),
  date: timestamp("date").notNull().defaultNow(),
});

export const insertContactSchema = createInsertSchema(contactsTable).omit({ id: true, createdAt: true });
export const insertInteractionSchema = createInsertSchema(interactionsTable).omit({ id: true });

export type InsertContact = z.infer<typeof insertContactSchema>;
export type Contact = typeof contactsTable.$inferSelect;
export type Interaction = typeof interactionsTable.$inferSelect;
