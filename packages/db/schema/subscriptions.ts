import { relations } from "drizzle-orm"
import { pgTable, timestamp, uuid, varchar } from "drizzle-orm/pg-core"
import { usersTable } from "./users"

/**
 * Mirror of the user's Stripe subscription. Source of truth is Stripe; this table is
 * updated only by verified webhooks — never trust the client. See ADR-008.
 */
export const subscriptionsTable = pgTable("subscriptions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => usersTable.id),
  stripeSubscriptionId: varchar("stripe_subscription_id", { length: 100 }).notNull().unique(),
  plan: varchar("plan", { length: 20 }).notNull(),
  // active | trialing | past_due | canceled | unpaid | incomplete
  status: varchar("status", { length: 30 }).notNull(),
  currentPeriodEnd: timestamp("current_period_end", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
})

export const subscriptionsRelations = relations(subscriptionsTable, ({ one }) => ({
  user: one(usersTable, { fields: [subscriptionsTable.userId], references: [usersTable.id] }),
}))

export type DbSubscription = typeof subscriptionsTable.$inferSelect
export type DbSubscriptionInsert = typeof subscriptionsTable.$inferInsert
