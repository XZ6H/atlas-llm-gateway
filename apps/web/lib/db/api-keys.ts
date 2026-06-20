import { generateApiKey, hashApiKey } from "@/lib/gateway/crypto"
import type { AnyPgDb } from "@of-fandom/db"
import { apiKeysTable } from "@of-fandom/db"
import { and, eq, isNull } from "drizzle-orm"

/** Issue a new Atlas key. Returns the row plus the raw key (shown once). */
export async function issueApiKey(
  db: AnyPgDb,
  input: { userId: string; label?: string | null; budgetUsdMonthly?: number | null },
) {
  const key = generateApiKey()
  const [row] = await db
    .insert(apiKeysTable)
    .values({
      userId: input.userId,
      keyHash: key.hash,
      prefix: key.prefix,
      last4: key.last4,
      label: input.label ?? null,
      budgetUsdMonthly: input.budgetUsdMonthly != null ? String(input.budgetUsdMonthly) : null,
    })
    .returning()
  if (!row) throw new Error("issueApiKey: no rows returned")
  return { row, raw: key.raw }
}

export async function listApiKeys(db: AnyPgDb, userId: string) {
  return db.select().from(apiKeysTable).where(eq(apiKeysTable.userId, userId))
}

/** Resolve a presented raw key to its live (non-revoked) record. */
export async function getActiveApiKeyByRaw(db: AnyPgDb, raw: string) {
  const [row] = await db
    .select()
    .from(apiKeysTable)
    .where(and(eq(apiKeysTable.keyHash, hashApiKey(raw)), isNull(apiKeysTable.revokedAt)))
    .limit(1)
  return row ?? null
}

export async function revokeApiKey(db: AnyPgDb, userId: string, id: string): Promise<boolean> {
  const updated = await db
    .update(apiKeysTable)
    .set({ revokedAt: new Date() })
    .where(
      and(eq(apiKeysTable.id, id), eq(apiKeysTable.userId, userId), isNull(apiKeysTable.revokedAt)),
    )
    .returning({ id: apiKeysTable.id })
  return updated.length > 0
}

export async function touchApiKey(db: AnyPgDb, id: string) {
  await db.update(apiKeysTable).set({ lastUsedAt: new Date() }).where(eq(apiKeysTable.id, id))
}

export async function countActiveApiKeys(db: AnyPgDb, userId: string): Promise<number> {
  const rows = await db
    .select({ id: apiKeysTable.id })
    .from(apiKeysTable)
    .where(and(eq(apiKeysTable.userId, userId), isNull(apiKeysTable.revokedAt)))
  return rows.length
}

export async function setApiKeyBudget(
  db: AnyPgDb,
  userId: string,
  id: string,
  budgetUsdMonthly: number | null,
): Promise<boolean> {
  const updated = await db
    .update(apiKeysTable)
    .set({ budgetUsdMonthly: budgetUsdMonthly != null ? String(budgetUsdMonthly) : null })
    .where(and(eq(apiKeysTable.id, id), eq(apiKeysTable.userId, userId)))
    .returning({ id: apiKeysTable.id })
  return updated.length > 0
}
