import { relations } from "drizzle-orm"
import { date, integer, pgEnum, pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core"
import { benchmarksTable } from "./benchmarks"
import { factsTable } from "./facts"
import { newsTable } from "./news"
import { pricingTable } from "./pricing"

export const modelStatusEnum = pgEnum("model_status", ["active", "deprecated", "retired"])

export const licenseEnum = pgEnum("model_license", ["proprietary", "open_weights"])

export const summaryStatusEnum = pgEnum("summary_status", ["ai_draft", "approved"])

export const modelsTable = pgTable("models", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: varchar("slug", { length: 100 }).notNull().unique(),
  name: varchar("name", { length: 150 }).notNull(),
  // Exact API string (e.g. "claude-opus-4-8") or HF repo for open weights; null if unreleased via API
  apiModelId: varchar("api_model_id", { length: 150 }),
  lab: varchar("lab", { length: 100 }).notNull(),
  family: varchar("family", { length: 100 }).notNull(),
  status: modelStatusEnum("status").notNull().default("active"),
  releaseDate: date("release_date"),
  // Labs publish coarse values ("Jan 2026"), so text not date
  knowledgeCutoff: varchar("knowledge_cutoff", { length: 50 }),
  contextWindow: integer("context_window"),
  maxOutput: integer("max_output"),
  modalitiesIn: text("modalities_in").array().notNull().default(["text"]),
  modalitiesOut: text("modalities_out").array().notNull().default(["text"]),
  license: licenseEnum("license").notNull().default("proprietary"),
  summary: text("summary"),
  summaryStatus: summaryStatusEnum("summary_status"),
  // Source siblings: announcement cites release_date + summary, docs cite spec-sheet facts
  announcementUrl: text("announcement_url"),
  docsUrl: text("docs_url"),
  deprecationDate: date("deprecation_date"),
  retirementDate: date("retirement_date"),
  migrationTargetSlug: varchar("migration_target_slug", { length: 100 }),
  lifecycleSourceUrl: text("lifecycle_source_url"),
  lastVerifiedAt: timestamp("last_verified_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
})

export const modelsRelations = relations(modelsTable, ({ many }) => ({
  pricing: many(pricingTable),
  benchmarks: many(benchmarksTable),
  facts: many(factsTable),
  news: many(newsTable),
}))

export type DbModel = typeof modelsTable.$inferSelect
export type DbModelInsert = typeof modelsTable.$inferInsert
