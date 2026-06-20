import Link from "next/link"

type NewsItem = {
  id: string
  title: string
  source: string
  url: string
  sentiment: "positive" | "neutral" | "negative" | null
  publishedAt: Date | string
  modelSlug?: string | null
  modelName?: string | null
}

const SENTIMENT = {
  positive: { glyph: "▲", className: "text-[var(--color-active)]", label: "Positive" },
  neutral: { glyph: "—", className: "text-[var(--color-ink-faint)]", label: "Neutral" },
  negative: { glyph: "▼", className: "text-[var(--color-accent)]", label: "Negative" },
}

function timeAgo(date: Date | string): string {
  const ms = Date.now() - new Date(date).getTime()
  const h = Math.floor(ms / 3_600_000)
  if (h < 1) return "just now"
  if (h < 24) return `${h}h ago`
  const d = Math.floor(h / 24)
  return `${d}d ago`
}

export function NewsStrip({
  articles,
  heading = "In the news",
}: { articles: NewsItem[]; heading?: string }) {
  return (
    <section className="section-rule">
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="section-label">{heading}</h2>
        <Link
          href="/news"
          className="text-sm text-[var(--color-accent)] hover:underline underline-offset-4"
        >
          All news →
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-px overflow-hidden border border-[var(--color-rule)] bg-[var(--color-rule)] rounded-[var(--radius-md)] sm:grid-cols-2 lg:grid-cols-3">
        {articles.map((article) => {
          const s = article.sentiment ? SENTIMENT[article.sentiment] : null
          return (
            <a
              key={article.id}
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col gap-3 bg-[var(--color-paper-raised)] p-4 transition-colors hover:bg-[var(--color-paper)]"
            >
              <div className="flex items-center justify-between font-mono text-[0.6875rem] text-[var(--color-ink-faint)]">
                <span className="uppercase tracking-wider">{article.source}</span>
                <span>{timeAgo(article.publishedAt)}</span>
              </div>

              <p className="line-clamp-2 text-sm font-medium leading-snug text-[var(--color-ink)] group-hover:text-[var(--color-accent)] transition-colors">
                {article.title}
              </p>

              <div className="mt-auto flex items-center justify-between">
                {article.modelSlug && article.modelName ? (
                  <span className="text-xs text-[var(--color-ink-muted)]">{article.modelName}</span>
                ) : (
                  <span />
                )}
                {s && (
                  <span className={`font-mono text-xs ${s.className}`} title={s.label}>
                    {s.glyph} {s.label}
                  </span>
                )}
              </div>
            </a>
          )
        })}
      </div>
    </section>
  )
}
