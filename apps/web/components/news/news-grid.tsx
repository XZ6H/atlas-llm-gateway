type NewsItem = {
  id: string
  title: string
  summary?: string | null
  source: string
  url: string
  sentiment: "positive" | "neutral" | "negative" | null
  publishedAt: Date | string
  modelName?: string | null
}

const SENTIMENT = {
  positive: { glyph: "▲", className: "text-[var(--color-active)]", label: "Positive" },
  neutral: { glyph: "—", className: "text-[var(--color-ink-faint)]", label: "Neutral" },
  negative: { glyph: "▼", className: "text-[var(--color-accent)]", label: "Negative" },
}

function formatDate(date: Date | string): string {
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

export function NewsGrid({ articles }: { articles: NewsItem[] }) {
  return (
    <div className="flex flex-col" data-testid="news-grid">
      {articles.map((article) => {
        const s = article.sentiment ? SENTIMENT[article.sentiment] : null
        return (
          <a
            key={article.id}
            href={article.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex flex-col gap-1.5 border-b border-[var(--color-rule)] py-5 first:pt-0 last:border-b-0"
          >
            <div className="flex items-center gap-3 font-mono text-[0.6875rem] text-[var(--color-ink-faint)]">
              <span className="uppercase tracking-wider">{article.source}</span>
              <span>·</span>
              <span>{formatDate(article.publishedAt)}</span>
              {article.modelName && (
                <>
                  <span>·</span>
                  <span className="text-[var(--color-ink-muted)]">{article.modelName}</span>
                </>
              )}
              {s && (
                <span className={`ml-auto ${s.className}`} title={s.label}>
                  {s.glyph} {s.label}
                </span>
              )}
            </div>
            <p className="font-display text-lg leading-snug text-[var(--color-ink)] group-hover:text-[var(--color-accent)] transition-colors">
              {article.title}
            </p>
            {article.summary && (
              <p className="line-clamp-2 max-w-2xl text-sm text-[var(--color-ink-muted)]">
                {article.summary}
              </p>
            )}
          </a>
        )
      })}
    </div>
  )
}
