import { relations } from "drizzle-orm"
import { pgEnum, pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core"
import { apiKeysTable } from "./api-keys"
import { credentialsTable } from "./credentials"
import { requestLogsTable } from "./request-logs"
import { subscriptionsTable } from "./subscriptions"

export const planEnum = pgEnum("user_plan", ["free", "pro", "team"])

export const usersTable = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: varchar("email", { length: 320 }).notNull().unique(),
  // scrypt hash, format: scrypt$N$r$p$salt_b64$hash_b64
  passwordHash: text("password_hash").notNull(),
  plan: planEnum("plan").notNull().default("free"),
  stripeCustomerId: varchar("stripe_customer_id", { length: 100 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
})

export const sessionsTable = pgTable("user_sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => usersTable.id),
  // sha256 of the opaque session token; the raw token lives only in the cookie
  tokenHash: varchar("token_hash", { length: 64 }).notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
})

export const usersRelations = relations(usersTable, ({ many }) => ({
  sessions: many(sessionsTable),
  credentials: many(credentialsTable),
  apiKeys: many(apiKeysTable),
  requestLogs: many(requestLogsTable),
  subscriptions: many(subscriptionsTable),
}))

export const sessionsRelations = relations(sessionsTable, ({ one }) => ({
  user: one(usersTable, { fields: [sessionsTable.userId], references: [usersTable.id] }),
}))

export type DbUser = typeof usersTable.$inferSelect
export type DbUserInsert = typeof usersTable.$inferInsert
export type DbSession = typeof sessionsTable.$inferSelect
