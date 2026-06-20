import { PLANS, PRO_PRICE_USD } from "@/lib/gateway/plans"
import type { Metadata } from "next"
import Link from "next/link"

export const metadata: Metadata = {
  title: "Pricing — Atlas LLM Gateway",
  description:
    "Free to start. Pro at $29/mo for unlimited metered requests, budgets, longer retention, and cheaper-model recommendations. Bring your own provider keys.",
}

function fmtLimit(n: number): string {
  return Number.isFinite(n) ? n.toLocaleString() : "Unlimited"
}

const ROWS: { label: string; free: string; pro: string }[] = [
  { label: "Metered requests / mo", free: fmtLimit(PLANS.free.monthlyRequests), pro: "Unlimited" },
  {
    label: "Log retention",
    free: `${PLANS.free.retentionDays} days`,
    pro: `${PLANS.pro.retentionDays} days`,
  },
  {
    label: "Atlas API keys",
    free: String(PLANS.free.maxAtlasKeys),
    pro: String(PLANS.pro.maxAtlasKeys),
  },
  {
    label: "Provider keys",
    free: String(PLANS.free.maxProviderKeys),
    pro: String(PLANS.pro.maxProviderKeys),
  },
  { label: "Per-key budgets & spend caps", free: "—", pro: "✓" },
  { label: "Cheaper-model recommendations", free: "—", pro: "✓" },
  { label: "Bring your own provider keys", free: "✓", pro: "✓" },
]

export default function PricingPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <div className="text-center">
        <h1 className="font-display text-4xl text-[var(--color-ink)] sm:text-5xl">Pricing</h1>
        <p className="mx-auto mt-3 max-w-xl text-[var(--color-ink-muted)]">
          You pay providers directly with your own keys. Atlas charges a flat subscription for the
          metering, governance, and optimization layer — no markup on your tokens.
        </p>
      </div>

      <div className="mt-12 grid gap-px overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-rule)] bg-[var(--color-rule)] sm:grid-cols-2">
        {/* Free */}
        <div className="flex flex-col gap-4 bg-[var(--color-paper-raised)] p-6">
          <div>
            <h2 className="font-display text-2xl text-[var(--color-ink)]">Free</h2>
            <p className="mt-1 font-mono text-3xl text-[var(--color-ink)]">$0</p>
          </div>
          <p className="text-sm text-[var(--color-ink-muted)]">
            Everything you need to start metering a side project.
          </p>
          <Link
            href="/signup"
            className="mt-auto rounded-[var(--radius-md)] border border-[var(--color-rule-strong)] px-5 py-2.5 text-center text-sm font-semibold text-[var(--color-ink)] transition-colors hover:bg-[var(--color-paper)]"
          >
            Start free
          </Link>
        </div>
        {/* Pro */}
        <div className="flex flex-col gap-4 bg-[var(--color-paper-raised)] p-6">
          <div>
            <h2 className="font-display text-2xl text-[var(--color-ink)]">
              Pro{" "}
              <span className="ml-1 font-mono text-xs uppercase tracking-wider text-[var(--color-accent)]">
                popular
              </span>
            </h2>
            <p className="mt-1 font-mono text-3xl text-[var(--color-ink)]">
              ${PRO_PRICE_USD}
              <span className="text-base text-[var(--color-ink-muted)]">/mo</span>
            </p>
          </div>
          <p className="text-sm text-[var(--color-ink-muted)]">
            Unlimited metered requests, budgets, longer retention, and cost recommendations.
          </p>
          <Link
            href="/signup"
            className="mt-auto rounded-[var(--radius-md)] bg-[var(--color-ink)] px-5 py-2.5 text-center text-sm font-semibold text-[var(--color-paper)] transition-opacity hover:opacity-85"
          >
            Start free, upgrade anytime
          </Link>
        </div>
      </div>

      {/* Comparison */}
      <table className="mt-10 w-full text-left">
        <thead>
          <tr className="border-b-2 border-[var(--color-rule-strong)]">
            <th className="section-label py-2 font-normal">Feature</th>
            <th className="section-label py-2 text-right font-normal">Free</th>
            <th className="section-label py-2 text-right font-normal">Pro</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map((r) => (
            <tr key={r.label} className="border-b border-[var(--color-rule)] last:border-b-0">
              <td className="py-2.5 text-sm text-[var(--color-ink)]">{r.label}</td>
              <td className="py-2.5 text-right font-mono text-sm text-[var(--color-ink-muted)]">
                {r.free}
              </td>
              <td className="py-2.5 text-right font-mono text-sm text-[var(--color-ink)]">
                {r.pro}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
