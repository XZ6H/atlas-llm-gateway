import type { AnyPgDb } from "@of-fandom/db"
import { factsTable } from "@of-fandom/db"
import { and, desc, eq } from "drizzle-orm"

export type FactInsert = {
  modelId: string
  fact: string
  category?: "changelog" | "capability" | "trivia"
  sourceUrl: string
  verified?: boolean
}

export async function addFact(db: AnyPgDb, input: FactInsert) {
  const [record] = await db.insert(factsTable).values(input).returning()
  if (!record) throw new Error("addFact: no rows returned")
  return record
}

export async function getFactsForModel(
  db: AnyPgDb,
  modelId: string,
  options?: { verifiedOnly?: boolean; category?: "changelog" | "capability" | "trivia" },
) {
  const conditions = [eq(factsTable.modelId, modelId)]
  if (options?.verifiedOnly) conditions.push(eq(factsTable.verified, true))
  if (options?.category) conditions.push(eq(factsTable.category, options.category))

  return db
    .select()
    .from(factsTable)
    .where(and(...conditions))
    .orderBy(desc(factsTable.createdAt))
}
