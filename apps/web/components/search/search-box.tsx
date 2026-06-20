"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useState } from "react"

type ModelHit = {
  id: string
  slug: string
  name: string
  lab: string
  family: string
  status: string
}

type NewsItem = {
  id: string
  title: string
  url: string
  source: string
  sentiment: string | null
  publishedAt: string
}

type SearchResults = {
  models: ModelHit[]
  news: NewsItem[]
  query: string
} | null

const STATUS_DOTS: Record<string, string> = {
  active: "bg-[var(--color-active)]",
  deprecated: "bg-[var(--color-deprecated)]",
  retired: "bg-[var(--color-retired)]",
}

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(id)
  }, [value, delay])
  return debounced
}

export function SearchBox({ initialQuery = "" }: { initialQuery?: string }) {
  const router = useRouter()
  const [query, setQuery] = useState(initialQuery)
  const [results, setResults] = useState<SearchResults>(null)
  const [loading, setLoading] = useState(false)
  const debouncedQuery = useDebounce(query, 300)

  const search = useCallback(async (q: string) => {
    if (q.trim().length < 2) {
      setResults(null)
      return
    }
    setLoading(true)
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q.trim())}`)
      if (!res.ok) throw new Error("Search failed")
      const json = await res.json()
      setResults(json.data)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    search(debouncedQuery)
    // update URL without full navigation
    const params = new URLSearchParams()
    if (debouncedQuery.trim()) params.set("q", debouncedQuery.trim())
    router.replace(params.toString() ? `/search?${params}` : "/search", { scroll: false })
  }, [debouncedQuery, search, router])

  const hasResults = results && (results.models.length > 0 || results.news.length > 0)

  return (
    <div className="space-y-8">
      {/* Search input */}
      <div className="relative">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search models, labs, news…"
          // biome-ignore lint/a11y/noAutofocus: dedicated search page — focusing the input on load is the intended UX
          autoFocus
          className="w-full rounded-[var(--radius-md)] border border-[var(--color-rule)] bg-[var(--color-paper-raised)] px-5 py-4 font-mono text-base text-[var(--color-ink)] placeholder:text-[var(--color-ink-faint)] outline-none focus:border-[var(--color-rule-strong)] transition-colors"
        />
        {loading && (
          <span className="absolute right-4 top-1/2 -translate-y-1/2 font-mono text-sm text-[var(--color-ink-faint)]">
            …
          </span>
        )}
      </div>

      {/* Results */}
      {results && (
        <div data-testid="search-results" className="space-y-8">
          {/* Models */}
          {results.models.length > 0 && (
            <section className="section-rule">
              <h2 className="section-label mb-3">
                Models{" "}
                <span className="text-[var(--color-ink-faint)]">{results.models.length}</span>
              </h2>
              <div className="flex flex-col">
                {results.models.map((m) => (
                  <Link
                    key={m.id}
                    href={`/models/${m.slug}`}
                    className="group flex items-center gap-3 border-b border-[var(--color-rule)] py-3 last:border-b-0"
                  >
                    <span
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${STATUS_DOTS[m.status] ?? "bg-[var(--color-ink-faint)]"}`}
                    />
                    <span className="font-medium text-[var(--color-ink)] group-hover:text-[var(--color-accent)] transition-colors">
                      {m.name}
                    </span>
                    <span className="text-sm text-[var(--color-ink-muted)]">{m.lab}</span>
                    <span className="ml-auto font-mono text-xs uppercase tracking-wider text-[var(--color-ink-faint)]">
                      {m.status}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* News */}
          {results.news.length > 0 && (
            <section className="section-rule">
              <h2 className="section-label mb-3">
                News <span className="text-[var(--color-ink-faint)]">{results.news.length}</span>
              </h2>
              <div className="flex flex-col">
                {results.news.map((article) => (
                  <a
                    key={article.id}
                    href={article.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex flex-col gap-0.5 border-b border-[var(--color-rule)] py-3 last:border-b-0"
                  >
                    <span className="text-sm font-medium text-[var(--color-ink)] line-clamp-1 group-hover:text-[var(--color-accent)] transition-colors">
                      {article.title}
                    </span>
                    <span className="font-mono text-[0.6875rem] uppercase tracking-wider text-[var(--color-ink-faint)]">
                      {article.source}
                    </span>
                  </a>
                ))}
              </div>
            </section>
          )}

          {!hasResults && query.trim().length >= 2 && (
            <div className="py-12 text-center">
              <p className="text-[var(--color-ink-muted)]">
                No results for{" "}
                <span className="font-medium text-[var(--color-ink)]">
                  &ldquo;{results.query}&rdquo;
                </span>
              </p>
            </div>
          )}
        </div>
      )}

      {!results && !loading && (
        <div data-testid="search-empty" className="py-12 text-center">
          <p className="text-[var(--color-ink-muted)]">
            Start typing to search models, labs, and news.
          </p>
        </div>
      )}
    </div>
  )
}
