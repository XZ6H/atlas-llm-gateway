import { listNewsArticles } from "@/lib/db/news"
import { getDb, newsTable } from "@of-fandom/db"
import type { AnyPgDb } from "@of-fandom/db"
import { and, count, eq } from "drizzle-orm"
import { NextResponse } from "next/server"
import { z } from "zod"

const QuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  modelId: z.string().uuid().optional(),
  sentiment: z.enum(["positive", "neutral", "negative"]).optional(),
})

export async function GET(req: Request) {
  const url = new URL(req.url)
  const params = Object.fromEntries(url.searchParams)

  const parsed = QuerySchema.safeParse(params)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.message }, { status: 400 })
  }

  const { cursor, limit, modelId, sentiment } = parsed.data
  const db = getDb() as unknown as AnyPgDb

  const conditions = []
  if (modelId) conditions.push(eq(newsTable.modelId, modelId))
  if (sentiment) conditions.push(eq(newsTable.sentiment, sentiment))

  const [result, totalRows] = await Promise.all([
    listNewsArticles(db, {
      limit,
      cursor: cursor ?? null,
      ...(modelId !== undefined && { modelId }),
      ...(sentiment !== undefined && { sentiment }),
    }),
    db
      .select({ count: count() })
      .from(newsTable)
      .where(conditions.length > 0 ? and(...conditions) : undefined),
  ])

  return NextResponse.json({
    data: result.articles,
    meta: {
      nextCursor: result.nextCursor,
      total: totalRows[0]?.count ?? 0,
    },
  })
}
