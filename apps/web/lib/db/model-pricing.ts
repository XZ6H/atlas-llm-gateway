import type { CandidateModel, ModelPricing } from "@/lib/gateway/cost"
import type { AnyPgDb } from "@of-fandom/db"
import { modelsTable, pricingTable } from "@of-fandom/db"
import { and, desc, eq, isNull, or, sql } from "drizzle-orm"

export type ResolvedPricing = {
  slug: string
  name: string
  lab: string
  contextWindow: number | null
  pricing: ModelPricing
}

function toPricing(row: {
  inputPerMtok: string
  outputPerMtok: string
  cachedInputPerMtok: string | null
}): ModelPricing {
  return {
    inputPerMtok: Number(row.inputPerMtok),
    outputPerMtok: Number(row.outputPerMtok),
    cachedInputPerMtok: row.cachedInputPerMtok != null ? Number(row.cachedInputPerMtok) : null,
  }
}

/**
 * Resolve a provider-native model id (e.g. "claude-opus-4-8", "gpt-5.5") to the Atlas
 * model and its current (latest) cited pricing. Matches on api_model_id or slug,
 * case-insensitively. Returns null when the model isn't in the atlas (cost = unknown).
 */
export async function getPricingForApiModel(
  db: AnyPgDb,
  providerModelId: string,
): Promise<ResolvedPricing | null> {
  const needle = providerModelId.toLowerCase()
  const [model] = await db
    .select()
    .from(modelsTable)
    .where(
      and(
        isNull(modelsTable.deletedAt),
        or(
          sql`lower(${modelsTable.apiModelId}) = ${needle}`,
          sql`lower(${modelsTable.slug}) = ${needle}`,
        ),
      ),
    )
    .limit(1)
  if (!model) return null

  const [price] = await db
    .select()
    .from(pricingTable)
    .where(eq(pricingTable.modelId, model.id))
    .orderBy(desc(pricingTable.effectiveDate))
    .limit(1)
  if (!price) return null

  return {
    slug: model.slug,
    name: model.name,
    lab: model.lab,
    contextWindow: model.contextWindow,
    pricing: toPricing(price),
  }
}

/**
 * All active models that have pricing, as recommendation candidates (latest snapshot each).
 */
export async function listPricingCandidates(db: AnyPgDb): Promise<CandidateModel[]> {
  const rows = await db.execute(sql`
    SELECT m.slug, m.name, m.lab, m.context_window AS "contextWindow",
           p.input_per_mtok AS "inputPerMtok",
           p.output_per_mtok AS "outputPerMtok",
           p.cached_input_per_mtok AS "cachedInputPerMtok"
    FROM models m
    INNER JOIN LATERAL (
      SELECT input_per_mtok, output_per_mtok, cached_input_per_mtok
      FROM pricing_snapshots WHERE model_id = m.id
      ORDER BY effective_date DESC LIMIT 1
    ) p ON TRUE
    WHERE m.deleted_at IS NULL AND m.status = 'active'
  `)
  const result = rows as {
    rows: {
      slug: string
      name: string
      lab: string
      contextWindow: number | null
      inputPerMtok: string
      outputPerMtok: string
      cachedInputPerMtok: string | null
    }[]
  }
  return result.rows.map((r) => ({
    slug: r.slug,
    name: r.name,
    lab: r.lab,
    contextWindow: r.contextWindow,
    pricing: toPricing(r),
  }))
}
