import { NewsGrid } from "@/components/news/news-grid"
import { listNewsArticles } from "@/lib/db/news"
import { getDb } from "@of-fandom/db"
import type { AnyPgDb } from "@of-fandom/db"
import type { Metadata, Route } from "next"
import Link from "next/link"

export const revalidate = 300

export const metadata: Metadata = {
  title: "AI Model News",
  description: "Daily news tagged to specific AI models — releases, benchmarks, deprecations.",
}

const SENTIMENTS = [
  { value: undefined, label: "All" },
  { value: "positive", label: "Positive" },
  { value: "neutral", label: "Neutral" },
  { value: "negative", label: "Negative" },
] as const

type PageProps = {
  searchParams: Promise<{ sentiment?: string }>
}

export default async function NewsPage({ searchParams }: PageProps) {
  const { sentiment: rawSentiment } = await searchParams
  const sentiment =
    rawSentiment === "positive" || rawSentiment === "neutral" || rawSentiment === "negative"
      ? rawSentiment
      : undefined

  const db = getDb() as unknown as AnyPgDb
  const { articles } = await listNewsArticles(db, {
    limit: 48,
    ...(sentiment !== undefined && { sentiment }),
  })

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="font-display text-4xl text-[var(--color-ink)] sm:text-5xl">News</h1>
        <p className="mt-2 text-[var(--color-ink-muted)]">
          {articles.length} article{articles.length !== 1 ? "s" : ""}, auto-tagged to the models
          they cover.
        </p>
      </div>

      {/* Sentiment filter tabs */}
      <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
        {SENTIMENTS.map(({ value, label }) => {
          const isActive = sentiment === value
          const href = (value ? `/news?sentiment=${value}` : "/news") as Route
          return (
            <Link
              key={label}
              href={href}
              className={`whitespace-nowrap rounded-[var(--radius-sm)] border px-4 py-1.5 font-mono text-xs transition-colors ${
                isActive
                  ? "border-[var(--color-rule-strong)] bg-[var(--color-ink)] text-[var(--color-paper)]"
                  : "border-[var(--color-rule)] text-[var(--color-ink-muted)] hover:border-[var(--color-rule-strong)]"
              }`}
            >
              {label}
            </Link>
          )
        })}
      </div>

      {articles.length > 0 ? (
        <NewsGrid articles={articles} />
      ) : (
        <div className="border border-dashed border-[var(--color-rule)] py-16 text-center rounded-[var(--radius-md)]">
          <p className="text-[var(--color-ink-muted)]">No articles yet for this filter.</p>
        </div>
      )}
    </div>
  )
}
