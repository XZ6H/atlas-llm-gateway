import type { AnyPgDb } from "@of-fandom/db"
import { sql } from "drizzle-orm"

export type LeaderboardSort = "inputPrice" | "outputPrice" | "contextWindow"

export type LeaderboardEntry = {
  id: string
  slug: string
  name: string
  lab: string
  status: "active" | "deprecated" | "retired"
  contextWindow: number | null
  rank: number
  inputPerMtok: number
  outputPerMtok: number
  pricingSourceUrl: string
  pricingEffectiveDate: string
}

const ORDER_BY: Record<LeaderboardSort, string> = {
  inputPrice: "p.input_per_mtok ASC",
  outputPrice: "p.output_per_mtok ASC",
  contextWindow: "m.context_window DESC NULLS LAST",
}

/**
 * Models ranked with their latest pricing snapshot joined in.
 * Models without any pricing are excluded — a price leaderboard
 * with unpriced rows is meaningless.
 */
export async function getLeaderboard(
  db: AnyPgDb,
  options?: { limit?: number; sort?: LeaderboardSort },
): Promise<LeaderboardEntry[]> {
  const limit = options?.limit ?? 100
  const sort = options?.sort ?? "inputPrice"

  const rows = await db.execute(sql`
    SELECT
      m.id,
      m.slug,
      m.name,
      m.lab,
      m.status,
      m.context_window   AS "contextWindow",
      p.input_per_mtok   AS "inputPerMtok",
      p.output_per_mtok  AS "outputPerMtok",
      p.source_url       AS "pricingSourceUrl",
      p.effective_date   AS "pricingEffectiveDate"
    FROM models m
    INNER JOIN LATERAL (
      SELECT input_per_mtok, output_per_mtok, source_url, effective_date
      FROM pricing_snapshots
      WHERE model_id = m.id
      ORDER BY effective_date DESC
      LIMIT 1
    ) p ON TRUE
    WHERE m.deleted_at IS NULL
    ORDER BY ${sql.raw(ORDER_BY[sort])}
    LIMIT ${limit}
  `)

  const result = rows as { rows: LeaderboardEntry[] }
  return result.rows.map((row, i) => ({
    ...row,
    rank: i + 1,
    inputPerMtok: Number(row.inputPerMtok),
    outputPerMtok: Number(row.outputPerMtok),
  }))
}
