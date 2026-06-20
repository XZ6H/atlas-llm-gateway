import { CiteLink } from "@/components/ui/cite-link"
import { formatDate, formatPrice } from "@/lib/utils/format"

type Snapshot = {
  id: string
  effectiveDate: string
  inputPerMtok: string | number
  outputPerMtok: string | number
  cachedInputPerMtok: string | number | null
  sourceUrl: string
}

/** Newest snapshot first (DB returns desc by effective date). First row is "current". */
export function PricingTable({ snapshots }: { snapshots: Snapshot[] }) {
  if (snapshots.length === 0) {
    return (
      <p className="py-4 text-sm text-[var(--color-ink-muted)]">
        No published pricing — open-weights models are priced by the host, not the lab.
      </p>
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left">
        <thead>
          <tr className="border-b border-[var(--color-rule-strong)]">
            <th className="section-label py-2 pr-4 font-normal">Effective</th>
            <th className="section-label py-2 pr-4 font-normal text-right">Input /Mtok</th>
            <th className="section-label py-2 pr-4 font-normal text-right">Output /Mtok</th>
            <th className="section-label py-2 pr-4 font-normal text-right">Cached in</th>
            <th className="py-2" />
          </tr>
        </thead>
        <tbody>
          {snapshots.map((s, i) => (
            <tr
              key={s.id}
              className={`border-b border-[var(--color-rule)] last:border-b-0 ${
                i === 0 ? "" : "text-[var(--color-ink-muted)]"
              }`}
            >
              <td className="py-2.5 pr-4 font-mono text-xs">
                {formatDate(s.effectiveDate)}
                {i === 0 && (
                  <span className="ml-2 rounded-[var(--radius-sm)] bg-[var(--color-accent-soft)] px-1.5 py-0.5 font-mono text-[0.625rem] uppercase tracking-wider text-[var(--color-accent)]">
                    current
                  </span>
                )}
              </td>
              <td className="py-2.5 pr-4 text-right font-mono text-sm">
                {formatPrice(s.inputPerMtok)}
              </td>
              <td className="py-2.5 pr-4 text-right font-mono text-sm">
                {formatPrice(s.outputPerMtok)}
              </td>
              <td className="py-2.5 pr-4 text-right font-mono text-sm">
                {s.cachedInputPerMtok != null ? formatPrice(s.cachedInputPerMtok) : "—"}
              </td>
              <td className="py-2.5 text-right">
                <CiteLink href={s.sourceUrl} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
