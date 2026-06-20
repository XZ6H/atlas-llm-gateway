import { relations } from "drizzle-orm"
import { boolean, numeric, pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core"
import { modelsTable } from "./models"

/**
 * Published benchmark scores only — we never run benchmarks ourselves.
 * self_reported distinguishes a lab's own number from an independent one.
 */
export const benchmarksTable = pgTable("benchmark_scores", {
  id: uuid("id").primaryKey().defaultRandom(),
  modelId: uuid("model_id")
    .notNull()
    .references(() => modelsTable.id),
  benchmark: varchar("benchmark", { length: 100 }).notNull(),
  score: numeric("score", { precision: 6, scale: 2 }).notNull(),
  maxScore: numeric("max_score", { precision: 6, scale: 2 }).notNull().default("100"),
  selfReported: boolean("self_reported").notNull().default(true),
  sourceUrl: text("source_url").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
})

export const benchmarksRelations = relations(benchmarksTable, ({ one }) => ({
  model: one(modelsTable, {
    fields: [benchmarksTable.modelId],
    references: [modelsTable.id],
  }),
}))

export type DbBenchmarkScore = typeof benchmarksTable.$inferSelect
export type DbBenchmarkScoreInsert = typeof benchmarksTable.$inferInsert
