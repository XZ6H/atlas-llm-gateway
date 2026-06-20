import { getDb, modelsTable, newsTable } from "@of-fandom/db"
import type { AnyPgDb } from "@of-fandom/db"
import { and, desc, isNull, or, sql } from "drizzle-orm"
import { NextResponse } from "next/server"
import { z } from "zod"

const QuerySchema = z.object({
  q: z.string().min(1).max(200),
  limit: z.coerce.number().int().min(1).max(50).default(20),
})

// Trigram word_similarity threshold for typo-tolerant model matching.
// 0.25 catches multi-word typos like "claud opus" -> "Claude Opus" while
// staying above the noise floor (unrelated names score 0 against such queries).
const TRIGRAM_THRESHOLD = 0.25

export async function GET(req: Request) {
  const url = new URL(req.url)
  const parsed = QuerySchema.safeParse(Object.fromEntries(url.searchParams))
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.message }, { status: 400 })
  }

  const { q, limit } = parsed.data
  const db = getDb() as unknown as AnyPgDb
  const pattern = `%${q}%`

  const nameSimilarity = sql<number>`word_similarity(${q}, ${modelsTable.name})`
  const newsTsvector = sql`to_tsvector('english', ${newsTable.title} || ' ' || coalesce(${newsTable.summary}, ''))`
  const newsQuery = sql`websearch_to_tsquery('english', ${q})`

  const [models, news] = await Promise.all([
    db
      .select({
        id: modelsTable.id,
        slug: modelsTable.slug,
        name: modelsTable.name,
        lab: modelsTable.lab,
        family: modelsTable.family,
        status: modelsTable.status,
      })
      .from(modelsTable)
      .where(
        and(
          isNull(modelsTable.deletedAt),
          or(
            sql`${modelsTable.name} ilike ${pattern}`,
            sql`${modelsTable.slug} ilike ${pattern}`,
            sql`${modelsTable.family} ilike ${pattern}`,
            sql`${modelsTable.lab} ilike ${pattern}`,
            sql`${modelsTable.apiModelId} ilike ${pattern}`,
            sql`${nameSimilarity} >= ${TRIGRAM_THRESHOLD}`,
          ),
        ),
      )
      .orderBy(desc(nameSimilarity))
      .limit(limit),
    db
      .select({
        id: newsTable.id,
        title: newsTable.title,
        url: newsTable.url,
        source: newsTable.source,
        sentiment: newsTable.sentiment,
        publishedAt: newsTable.publishedAt,
      })
      .from(newsTable)
      .where(sql`${newsTsvector} @@ ${newsQuery}`)
      .orderBy(desc(sql`ts_rank(${newsTsvector}, ${newsQuery})`))
      .limit(limit),
  ])

  return NextResponse.json({
    data: {
      models,
      news,
      total: models.length + news.length,
      query: q,
    },
  })
}
