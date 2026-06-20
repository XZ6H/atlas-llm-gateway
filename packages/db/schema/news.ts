import { relations } from "drizzle-orm"
import { pgEnum, pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core"
import { modelsTable } from "./models"

export const sentimentEnum = pgEnum("news_sentiment", ["positive", "neutral", "negative"])

export const newsTable = pgTable("news_articles", {
  id: uuid("id").primaryKey().defaultRandom(),
  modelId: uuid("model_id").references(() => modelsTable.id),
  title: varchar("title", { length: 500 }).notNull(),
  summary: text("summary"),
  url: text("url").notNull().unique(),
  source: varchar("source", { length: 200 }).notNull(),
  sentiment: sentimentEnum("sentiment"),
  publishedAt: timestamp("published_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
})

export const newsRelations = relations(newsTable, ({ one }) => ({
  model: one(modelsTable, {
    fields: [newsTable.modelId],
    references: [modelsTable.id],
  }),
}))

export type DbNewsArticle = typeof newsTable.$inferSelect
export type DbNewsArticleInsert = typeof newsTable.$inferInsert
