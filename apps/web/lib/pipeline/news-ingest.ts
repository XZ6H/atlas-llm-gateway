import { type KnownModel, tagArticle } from "@/lib/ai/tag-news"
import { listModels } from "@/lib/db/models"
import { getNewsArticleByUrl, insertNewsArticle } from "@/lib/db/news"
import type { AnyPgDb } from "@of-fandom/db"
import { type FetchedArticle, fetchArticles } from "./newsapi"

export type NewsIngestResult = {
  skipped?: boolean
  reason?: string
  processed: number
  tagged: number
  inserted: number
}

const DEFAULT_THRESHOLD = 0.7

/**
 * Core of the daily news ingest: fetch per-model articles from NewsAPI, tag each
 * with Claude, keep matches above the confidence threshold, and insert them attributed
 * to the primary (first) matched model. Deduped by url. Extracted from the Trigger.dev
 * task so it is directly testable. Missing keys → no-op skip (never throws).
 *
 * Queries NewsAPI per distinct model family + lab (not per model) — "Claude" surfaces
 * articles about every Claude model, and 12 models would otherwise burn 12 queries
 * on heavily overlapping results.
 */
export async function runNewsIngest(
  db: AnyPgDb,
  {
    newsApiKey,
    anthropicKey,
    confidenceThreshold = DEFAULT_THRESHOLD,
    pageSize = 20,
  }: {
    newsApiKey: string
    anthropicKey: string
    confidenceThreshold?: number
    pageSize?: number
  },
): Promise<NewsIngestResult> {
  if (!newsApiKey || !anthropicKey) {
    return { skipped: true, reason: "missing API keys", processed: 0, tagged: 0, inserted: 0 }
  }

  const { models } = await listModels(db, { limit: 200, status: "active" })
  const slugToId = new Map(models.map((m) => [m.slug, m.id]))
  const knownModels: KnownModel[] = models.map((m) => ({
    slug: m.slug,
    name: m.name,
    lab: m.lab,
    apiModelId: m.apiModelId,
  }))

  // One query per distinct family/lab pair, deduped by url within the run.
  const queries = [...new Set(models.map((m) => `"${m.family}" ${m.lab}`))]
  const byUrl = new Map<string, FetchedArticle>()
  for (const query of queries) {
    const articles = await fetchArticles({ query, apiKey: newsApiKey, pageSize })
    for (const article of articles) {
      if (!byUrl.has(article.url)) byUrl.set(article.url, article)
    }
  }

  let tagged = 0
  let inserted = 0

  for (const article of byUrl.values()) {
    let result: Awaited<ReturnType<typeof tagArticle>>
    try {
      result = await tagArticle({
        title: article.title,
        url: article.url,
        contentSnippet: article.description,
        knownModels,
        apiKey: anthropicKey,
      })
    } catch {
      // Malformed Claude output for one article must not fail the whole run.
      continue
    }

    const primarySlug = result.modelSlugs[0]
    const modelId = primarySlug ? slugToId.get(primarySlug) : undefined
    if (!modelId || result.confidence < confidenceThreshold) continue
    tagged++

    if (await getNewsArticleByUrl(db, article.url)) continue
    await insertNewsArticle(db, {
      modelId,
      title: article.title.slice(0, 500),
      summary: article.description,
      url: article.url,
      source: article.sourceName.slice(0, 200),
      sentiment: result.sentiment,
      publishedAt: new Date(article.publishedAt),
    })
    inserted++
  }

  return { processed: byUrl.size, tagged, inserted }
}
