import type { AnyPgDb } from "@of-fandom/db"
import { sessionsTable, usersTable } from "@of-fandom/db"
import { and, eq, gt } from "drizzle-orm"

export type Plan = "free" | "pro" | "team"

export async function createUser(db: AnyPgDb, input: { email: string; passwordHash: string }) {
  const [user] = await db
    .insert(usersTable)
    .values({ email: input.email.toLowerCase(), passwordHash: input.passwordHash })
    .returning()
  if (!user) throw new Error("createUser: no rows returned")
  return user
}

export async function getUserByEmail(db: AnyPgDb, email: string) {
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, email.toLowerCase()))
    .limit(1)
  return user ?? null
}

export async function getUserById(db: AnyPgDb, id: string) {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, id)).limit(1)
  return user ?? null
}

export async function setUserPlan(db: AnyPgDb, userId: string, plan: Plan) {
  const [user] = await db
    .update(usersTable)
    .set({ plan, updatedAt: new Date() })
    .where(eq(usersTable.id, userId))
    .returning()
  if (!user) throw new Error("setUserPlan: no rows returned")
  return user
}

export async function setStripeCustomerId(db: AnyPgDb, userId: string, stripeCustomerId: string) {
  const [user] = await db
    .update(usersTable)
    .set({ stripeCustomerId, updatedAt: new Date() })
    .where(eq(usersTable.id, userId))
    .returning()
  if (!user) throw new Error("setStripeCustomerId: no rows returned")
  return user
}

export async function getUserByStripeCustomerId(db: AnyPgDb, stripeCustomerId: string) {
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.stripeCustomerId, stripeCustomerId))
    .limit(1)
  return user ?? null
}

// ─── Sessions ──────────────────────────────────────────────────────────────

export async function createSession(
  db: AnyPgDb,
  input: { userId: string; tokenHash: string; expiresAt: Date },
) {
  const [session] = await db.insert(sessionsTable).values(input).returning()
  if (!session) throw new Error("createSession: no rows returned")
  return session
}

/** Look up the live (non-expired) user behind a session token hash. */
export async function getUserBySessionTokenHash(db: AnyPgDb, tokenHash: string) {
  const rows = await db
    .select({ user: usersTable })
    .from(sessionsTable)
    .innerJoin(usersTable, eq(sessionsTable.userId, usersTable.id))
    .where(and(eq(sessionsTable.tokenHash, tokenHash), gt(sessionsTable.expiresAt, new Date())))
    .limit(1)
  return rows[0]?.user ?? null
}

export async function deleteSession(db: AnyPgDb, tokenHash: string) {
  await db.delete(sessionsTable).where(eq(sessionsTable.tokenHash, tokenHash))
}
