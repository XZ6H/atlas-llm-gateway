import { relations } from "drizzle-orm"
import { numeric, pgTable, timestamp, uuid, varchar } from "drizzle-orm/pg-core"
import { usersTable } from "./users"

/**
 * An Atlas gateway key (atlas_sk_…) the customer uses to authenticate to the proxy.
 * Stored as a SHA-256 hash; raw key shown once at creation — see ADR-009.
 */
export const apiKeysTable = pgTable("atlas_api_keys", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => usersTable.id),
  keyHash: varchar("key_hash", { length: 64 }).notNull().unique(),
  prefix: varchar("prefix", { length: 16 }).notNull(),
  last4: varchar("last4", { length: 8 }).notNull(),
  label: varchar("label", { length: 100 }),
  // optional per-key monthly spend cap in USD; null = no cap
  budgetUsdMonthly: numeric("budget_usd_monthly", { precision: 12, scale: 4 }),
  lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
})

export const apiKeysRelations = relations(apiKeysTable, ({ one }) => ({
  user: one(usersTable, { fields: [apiKeysTable.userId], references: [usersTable.id] }),
}))

export type DbApiKey = typeof apiKeysTable.$inferSelect
export type DbApiKeyInsert = typeof apiKeysTable.$inferInsert
