import type { AnyPgDb } from "@of-fandom/db"
import { pricingTable } from "@of-fandom/db"
import { desc, eq } from "drizzle-orm"

export type PricingInsert = {
  modelId: string
  inputPerMtok: string
  outputPerMtok: string
  cachedInputPerMtok?: string | null
  effectiveDate: string
  sourceUrl: string
}

export async function addPricingSnapshot(db: AnyPgDb, input: PricingInsert) {
  const [record] = await db.insert(pricingTable).values(input).returning()
  if (!record) throw new Error("addPricingSnapshot: no rows returned")
  return record
}

/** Full price history, newest first. */
export async function getPricingForModel(db: AnyPgDb, modelId: string) {
  return db
    .select()
    .from(pricingTable)
    .where(eq(pricingTable.modelId, modelId))
    .orderBy(desc(pricingTable.effectiveDate))
}

/** Current price = the snapshot with the latest effective date. */
export async function getCurrentPricing(db: AnyPgDb, modelId: string) {
  const [record] = await db
    .select()
    .from(pricingTable)
    .where(eq(pricingTable.modelId, modelId))
    .orderBy(desc(pricingTable.effectiveDate))
    .limit(1)
  return record ?? null
}
