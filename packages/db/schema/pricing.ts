import { relations } from "drizzle-orm"
import { date, numeric, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core"
import { modelsTable } from "./models"

/**
 * Append-only pricing snapshots. Current price = latest effective_date per model.
 * History accumulates as a byproduct — never update rows, insert new ones.
 */
export const pricingTable = pgTable("pricing_snapshots", {
  id: uuid("id").primaryKey().defaultRandom(),
  modelId: uuid("model_id")
    .notNull()
    .references(() => modelsTable.id),
  inputPerMtok: numeric("input_per_mtok", { precision: 10, scale: 4 }).notNull(),
  outputPerMtok: numeric("output_per_mtok", { precision: 10, scale: 4 }).notNull(),
  cachedInputPerMtok: numeric("cached_input_per_mtok", { precision: 10, scale: 4 }),
  effectiveDate: date("effective_date").notNull(),
  sourceUrl: text("source_url").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
})

export const pricingRelations = relations(pricingTable, ({ one }) => ({
  model: one(modelsTable, {
    fields: [pricingTable.modelId],
    references: [modelsTable.id],
  }),
}))

export type DbPricingSnapshot = typeof pricingTable.$inferSelect
export type DbPricingSnapshotInsert = typeof pricingTable.$inferInsert
