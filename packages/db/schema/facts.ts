import { relations } from "drizzle-orm"
import { boolean, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core"
import { modelsTable } from "./models"

export const factCategoryEnum = pgEnum("fact_category", ["changelog", "capability", "trivia"])

export const factsTable = pgTable("model_facts", {
  id: uuid("id").primaryKey().defaultRandom(),
  modelId: uuid("model_id")
    .notNull()
    .references(() => modelsTable.id),
  fact: text("fact").notNull(),
  category: factCategoryEnum("category").notNull().default("trivia"),
  sourceUrl: text("source_url").notNull(),
  verified: boolean("verified").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
})

export const factsRelations = relations(factsTable, ({ one }) => ({
  model: one(modelsTable, {
    fields: [factsTable.modelId],
    references: [modelsTable.id],
  }),
}))

export type DbModelFact = typeof factsTable.$inferSelect
export type DbModelFactInsert = typeof factsTable.$inferInsert
