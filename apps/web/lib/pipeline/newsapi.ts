export type FetchedArticle = {
  title: string
  url: string
  description: string
  publishedAt: string
  sourceName: string
}

type NewsApiArticle = {
  title?: string | null
  url?: string | null
  description?: string | null
  publishedAt?: string | null
  source?: { name?: string | null } | null
}

type NewsApiResponse = {
  status: string
  totalResults: number
  articles: NewsApiArticle[]
}

const ENDPOINT = "https://newsapi.org/v2/everything"

/**
 * Fetch recent articles matching `query` from NewsAPI's /v2/everything endpoint.
 * Articles missing a title or url are dropped — they can't be deduped or displayed.
 */
export async function fetchArticles({
  query,
  apiKey,
  pageSize = 20,
  language = "en",
}: {
  query: string
  apiKey: string
  pageSize?: number
  language?: string
}): Promise<FetchedArticle[]> {
  const url = new URL(ENDPOINT)
  url.searchParams.set("q", query)
  url.searchParams.set("language", language)
  url.searchParams.set("pageSize", String(pageSize))
  url.searchParams.set("sortBy", "publishedAt")

  const res = await fetch(url, { headers: { "x-api-key": apiKey } })
  if (!res.ok) {
    throw new Error(`NewsAPI request failed: ${res.status} ${res.statusText}`)
  }

  const body = (await res.json()) as NewsApiResponse
  return body.articles
    .filter((a): a is NewsApiArticle => Boolean(a.title) && Boolean(a.url))
    .map((a) => ({
      title: a.title ?? "",
      url: a.url ?? "",
      description: a.description ?? "",
      publishedAt: a.publishedAt ?? "",
      sourceName: a.source?.name ?? "",
    }))
}
