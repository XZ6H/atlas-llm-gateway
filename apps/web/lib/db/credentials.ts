import { decryptSecret, encryptSecret, last4 } from "@/lib/gateway/crypto"
import type { Provider } from "@/lib/schemas/account"
import type { AnyPgDb } from "@of-fandom/db"
import { credentialsTable } from "@of-fandom/db"
import { and, eq } from "drizzle-orm"

/** Store a provider key encrypted; returns the row (without plaintext). */
export async function addCredential(
  db: AnyPgDb,
  input: { userId: string; provider: Provider; apiKey: string; label?: string | null },
) {
  const enc = encryptSecret(input.apiKey)
  const [row] = await db
    .insert(credentialsTable)
    .values({
      userId: input.userId,
      provider: input.provider,
      label: input.label ?? null,
      ciphertext: enc.ciphertext,
      iv: enc.iv,
      authTag: enc.authTag,
      last4: last4(input.apiKey),
    })
    .returning()
  if (!row) throw new Error("addCredential: no rows returned")
  return row
}

export async function listCredentials(db: AnyPgDb, userId: string) {
  return db.select().from(credentialsTable).where(eq(credentialsTable.userId, userId))
}

/** Decrypt the user's key for a given provider (most recent). Used at request time only. */
export async function getDecryptedProviderKey(
  db: AnyPgDb,
  userId: string,
  provider: Provider,
): Promise<string | null> {
  const [row] = await db
    .select()
    .from(credentialsTable)
    .where(and(eq(credentialsTable.userId, userId), eq(credentialsTable.provider, provider)))
    .orderBy(credentialsTable.createdAt)
    .limit(1)
  if (!row) return null
  return decryptSecret({ ciphertext: row.ciphertext, iv: row.iv, authTag: row.authTag })
}

export async function deleteCredential(db: AnyPgDb, userId: string, id: string): Promise<boolean> {
  const deleted = await db
    .delete(credentialsTable)
    .where(and(eq(credentialsTable.id, id), eq(credentialsTable.userId, userId)))
    .returning({ id: credentialsTable.id })
  return deleted.length > 0
}
