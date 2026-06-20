import { CiteLink } from "@/components/ui/cite-link"
import { StatusBadge } from "@/components/ui/status-badge"
import { formatContext, formatDate, formatPrice } from "@/lib/utils/format"
import Link from "next/link"

export type LeaderboardRow = {
  rank: number
  slug: string
  name: string
  lab: string
  status: "active" | "deprecated" | "retired"
  contextWindow: number | null
  inputPerMtok: number
  outputPerMtok: number
  pricingSourceUrl: string
  pricingEffectiveDate: string
}

export function LeaderboardTable({ rows }: { rows: LeaderboardRow[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left" data-testid="leaderboard-table">
        <thead>
          <tr className="border-b-2 border-[var(--color-rule-strong)]">
            <th className="section-label py-2.5 pr-3 font-normal">#</th>
            <th className="section-label py-2.5 pr-4 font-normal">Model</th>
            <th className="section-label hidden py-2.5 pr-4 font-normal sm:table-cell">Lab</th>
            <th className="section-label py-2.5 pr-4 text-right font-normal">Ctx</th>
            <th className="section-label py-2.5 pr-4 text-right font-normal">In /Mtok</th>
            <th className="section-label py-2.5 pr-4 text-right font-normal">Out /Mtok</th>
            <th className="section-label hidden py-2.5 text-right font-normal md:table-cell">
              As of
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.slug} className="border-b border-[var(--color-rule)] last:border-b-0">
              <td className="py-3 pr-3 font-mono text-xs text-[var(--color-ink-faint)]">
                {row.rank}
              </td>
              <td className="py-3 pr-4">
                <Link
                  href={`/models/${row.slug}`}
                  className="font-medium text-[var(--color-ink)] hover:text-[var(--color-accent)] transition-colors"
                >
                  {row.name}
                </Link>
                <span className="ml-2 hidden lg:inline-block">
                  <StatusBadge status={row.status} />
                </span>
              </td>
              <td className="hidden py-3 pr-4 text-sm text-[var(--color-ink-muted)] sm:table-cell">
                {row.lab}
              </td>
              <td className="py-3 pr-4 text-right font-mono text-sm text-[var(--color-ink-muted)]">
                {formatContext(row.contextWindow)}
              </td>
              <td className="py-3 pr-4 text-right font-mono text-sm text-[var(--color-ink)]">
                {formatPrice(row.inputPerMtok)}
              </td>
              <td className="py-3 pr-4 text-right font-mono text-sm text-[var(--color-ink)]">
                {formatPrice(row.outputPerMtok)}
              </td>
              <td className="hidden py-3 text-right font-mono text-xs text-[var(--color-ink-faint)] md:table-cell">
                {formatDate(row.pricingEffectiveDate)}
                <CiteLink href={row.pricingSourceUrl} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
