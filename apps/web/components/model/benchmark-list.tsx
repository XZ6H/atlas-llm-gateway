import { CiteLink } from "@/components/ui/cite-link"

type Score = {
  id: string
  benchmark: string
  score: string | number
  maxScore: string | number
  selfReported: boolean
  sourceUrl: string
}

function fmt(n: string | number): string {
  const v = Number(n)
  return Number.isInteger(v) ? String(v) : String(Number(v.toFixed(1)))
}

export function BenchmarkList({ scores }: { scores: Score[] }) {
  if (scores.length === 0) {
    return (
      <p className="py-4 text-sm text-[var(--color-ink-muted)]">
        No published benchmark scores recorded yet.
      </p>
    )
  }

  return (
    <ul className="flex flex-col gap-4">
      {scores.map((s) => {
        const pct = Math.max(0, Math.min(100, (Number(s.score) / Number(s.maxScore)) * 100))
        return (
          <li key={s.id}>
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-sm text-[var(--color-ink)]">
                {s.benchmark}
                <CiteLink href={s.sourceUrl} />
              </span>
              <span className="font-mono text-sm text-[var(--color-ink)]">{fmt(s.score)}</span>
            </div>
            <div className="mt-1.5 flex items-center gap-3">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--color-paper-sunken)]">
                <div
                  data-testid="benchmark-bar"
                  className="h-full rounded-full bg-[var(--color-ink)]"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="font-mono text-[0.625rem] uppercase tracking-wider text-[var(--color-ink-faint)]">
                {s.selfReported ? "self-reported" : "independent"}
              </span>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
