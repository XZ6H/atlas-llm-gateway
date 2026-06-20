import { GatewayCta } from "@/components/layout/gateway-cta"
import { LeaderboardTable } from "@/components/leaderboard/leaderboard-table"
import { type LeaderboardSort, getLeaderboard } from "@/lib/db/leaderboard"
import { getDb } from "@of-fandom/db"
import type { AnyPgDb } from "@of-fandom/db"
import type { Metadata } from "next"
import Link from "next/link"

export const revalidate = 300 // refresh every 5 min

export const metadata: Metadata = {
  title: "Model Leaderboard — Pricing & Context Rankings",
  description:
    "AI models ranked by API price and context window, using each lab's latest published pricing. Every figure cited.",
}

const SORTS: { value: LeaderboardSort; label: string }[] = [
  { value: "inputPrice", label: "Cheapest input" },
  { value: "outputPrice", label: "Cheapest output" },
  { value: "contextWindow", label: "Largest context" },
]

type PageProps = {
  searchParams: Promise<{ sort?: string }>
}

export default async function LeaderboardPage({ searchParams }: PageProps) {
  const { sort: rawSort } = await searchParams
  const sort: LeaderboardSort =
    rawSort === "outputPrice" || rawSort === "contextWindow" ? rawSort : "inputPrice"

  const db = getDb() as unknown as AnyPgDb
  const entries = await getLeaderboard(db, { limit: 100, sort })

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <h1 className="font-display text-4xl text-[var(--color-ink)] sm:text-5xl">Leaderboard</h1>
        <p className="mt-2 text-[var(--color-ink-muted)]">
          {entries.length} model{entries.length !== 1 ? "s" : ""} ranked on the latest published
          pricing. Each row cites its source.
        </p>
      </div>

      {/* Sort tabs */}
      <div className="mb-8 flex gap-2 overflow-x-auto pb-1">
        {SORTS.map(({ value, label }) => {
          const isActive = sort === value
          return (
            <Link
              key={value}
              href={`/leaderboard?sort=${value}`}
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

      {entries.length > 0 ? (
        <LeaderboardTable rows={entries} />
      ) : (
        <div className="border border-dashed border-[var(--color-rule)] py-16 text-center rounded-[var(--radius-md)]">
          <p className="text-[var(--color-ink-muted)]">
            No models with published pricing yet. Check back soon.
          </p>
        </div>
      )}

      {entries.length > 0 && (
        <p className="mt-6 font-mono text-xs text-[var(--color-ink-faint)]">
          Prices are the lab&apos;s published API list prices — not negotiated, batch, or
          third-party-host rates. Open-weights models without official API pricing are excluded.
        </p>
      )}

      <div className="mt-12">
        <GatewayCta />
      </div>
    </div>
  )
}
