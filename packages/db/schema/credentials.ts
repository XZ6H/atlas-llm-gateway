import { relations } from "drizzle-orm"
import { pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core"
import { usersTable } from "./users"

/**
 * A customer's own provider API key (BYOK), encrypted at rest with AES-256-GCM.
 * Plaintext is never stored or returned after creation — see ADR-009.
 */
export const credentialsTable = pgTable("provider_credentials", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => usersTable.id),
  // canonical provider slug: "openai" | "anthropic" | "google" | "groq" | "openrouter" | ...
  provider: varchar("provider", { length: 50 }).notNull(),
  label: varchar("label", { length: 100 }),
  // AES-256-GCM components, base64
  ciphertext: text("ciphertext").notNull(),
  iv: varchar("iv", { length: 32 }).notNull(),
  authTag: varchar("auth_tag", { length: 32 }).notNull(),
  last4: varchar("last4", { length: 8 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
})

export const credentialsRelations = relations(credentialsTable, ({ one }) => ({
  user: one(usersTable, { fields: [credentialsTable.userId], references: [usersTable.id] }),
}))

export type DbCredential = typeof credentialsTable.$inferSelect
export type DbCredentialInsert = typeof credentialsTable.$inferInsert
