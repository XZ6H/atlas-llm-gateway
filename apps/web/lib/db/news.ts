import type { AnyPgDb } from "@of-fandom/db"
import { newsTable } from "@of-fandom/db"
import { and, desc, eq, gt } from "drizzle-orm"

export type NewsArticleInsert = {
  modelId: string | null
  title: string
  summary?: string | null
  url: string
  source: string
  sentiment: "positive" | "neutral" | "negative"
  publishedAt: Date
}

export type ListNewsOptions = {
  limit: number
  cursor?: string | null
  modelId?: string
  sentiment?: "positive" | "neutral" | "negative"
}

export type ListNewsResult = {
  articles: (typeof newsTable.$inferSelect)[]
  nextCursor: string | null
}

export async function insertNewsArticle(db: AnyPgDb, input: NewsArticleInsert) {
  const [article] = await db.insert(newsTable).values(input).returning()
  if (!article) throw new Error("insertNewsArticle: no rows returned")
  return article
}

export async function getNewsArticleByUrl(db: AnyPgDb, url: string) {
  const [article] = await db.select().from(newsTable).where(eq(newsTable.url, url)).limit(1)
  return article ?? null
}

export async function getNewsForModel(db: AnyPgDb, modelId: string, options?: { limit?: number }) {
  const q = db
    .select()
    .from(newsTable)
    .where(eq(newsTable.modelId, modelId))
    .orderBy(desc(newsTable.publishedAt))
  if (options?.limit) q.limit(options.limit)
  return q
}

export async function listNewsArticles(
  db: AnyPgDb,
  options: ListNewsOptions,
): Promise<ListNewsResult> {
  const { limit, cursor, modelId, sentiment } = options

  const conditions = []
  if (modelId) conditions.push(eq(newsTable.modelId, modelId))
  if (sentiment) conditions.push(eq(newsTable.sentiment, sentiment))
  if (cursor) conditions.push(gt(newsTable.id, cursor))

  const rows = await db
    .select()
    .from(newsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(newsTable.id)
    .limit(limit + 1)

  const hasMore = rows.length > limit
  const articles = hasMore ? rows.slice(0, limit) : rows
  const lastArticle = articles[articles.length - 1]
  const nextCursor = hasMore && lastArticle ? lastArticle.id : null

  return { articles, nextCursor }
}
