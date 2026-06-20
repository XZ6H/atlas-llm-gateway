import { relations } from "drizzle-orm"
import { integer, numeric, pgTable, timestamp, uuid, varchar } from "drizzle-orm/pg-core"
import { apiKeysTable } from "./api-keys"
import { usersTable } from "./users"

/**
 * One row per proxied gateway request. The metering + cost-attribution substrate.
 * cost_usd is computed from the cited pricing_snapshot for the model at request time.
 */
export const requestLogsTable = pgTable("request_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => usersTable.id),
  apiKeyId: uuid("api_key_id").references(() => apiKeysTable.id),
  provider: varchar("provider", { length: 50 }).notNull(),
  // the model id the caller requested (OpenAI-compatible string)
  model: varchar("model", { length: 150 }).notNull(),
  promptTokens: integer("prompt_tokens").notNull().default(0),
  completionTokens: integer("completion_tokens").notNull().default(0),
  cachedTokens: integer("cached_tokens").notNull().default(0),
  costUsd: numeric("cost_usd", { precision: 12, scale: 6 }).notNull().default("0"),
  latencyMs: integer("latency_ms").notNull().default(0),
  // HTTP-ish status of the proxied call (200, 402 budget, 429 quota, 5xx provider)
  status: integer("status").notNull(),
  streamed: integer("streamed").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
})

export const requestLogsRelations = relations(requestLogsTable, ({ one }) => ({
  user: one(usersTable, { fields: [requestLogsTable.userId], references: [usersTable.id] }),
  apiKey: one(apiKeysTable, {
    fields: [requestLogsTable.apiKeyId],
    references: [apiKeysTable.id],
  }),
}))

export type DbRequestLog = typeof requestLogsTable.$inferSelect
export type DbRequestLogInsert = typeof requestLogsTable.$inferInsert
