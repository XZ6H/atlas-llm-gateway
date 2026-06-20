import { ManageBillingButton, UpgradeButton } from "@/components/billing/plan-actions"
import { SpendChart } from "@/components/dashboard/spend-chart"
import { getCurrentUser } from "@/lib/auth/user-session"
import { getPricingForApiModel, listPricingCandidates } from "@/lib/db/model-pricing"
import { monthlySummary, recentLogs, spendByDay, spendByModel } from "@/lib/db/request-logs"
import { recommendCheaper } from "@/lib/gateway/cost"
import { planLimits } from "@/lib/gateway/plans"
import type { Plan } from "@/lib/schemas/account"
import { getDb } from "@of-fandom/db"
import type { AnyPgDb } from "@of-fandom/db"
import Link from "next/link"

export const dynamic = "force-dynamic"

function usd(n: number): string {
  return n < 1 ? `$${n.toFixed(4)}` : `$${n.toFixed(2)}`
}

export default async function DashboardPage() {
  const user = await getCurrentUser()
  if (!user) return null
  const db = getDb() as unknown as AnyPgDb

  const [summary, series, byModel, logs] = await Promise.all([
    monthlySummary(db, user.id),
    spendByDay(db, user.id, 30),
    spendByModel(db, user.id),
    recentLogs(db, user.id, 10),
  ])

  // Pro: recommend a cheaper model for the top-spend model
  let recommendation: { from: string; to: string; savingsPct: number } | null = null
  const limits = planLimits(user.plan as Plan)
  if (limits.recommendations && byModel[0]) {
    const current = await getPricingForApiModel(db, byModel[0].model)
    if (current) {
      const recs = recommendCheaper(
        { ...current, slug: current.slug },
        await listPricingCandidates(db),
      )
      if (recs[0]) {
        recommendation = { from: current.name, to: recs[0].name, savingsPct: recs[0].savingsPct }
      }
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl text-[var(--color-ink)]">Overview</h1>
        {user.plan === "free" ? (
          <div className="flex items-center gap-3">
            <span className="text-sm text-[var(--color-ink-muted)]">
              Free plan · {limits.monthlyRequests.toLocaleString()} req/mo
            </span>
            <UpgradeButton />
          </div>
        ) : (
          <ManageBillingButton />
        )}
      </div>

      {/* Headline stats */}
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-rule)] bg-[var(--color-rule)] sm:grid-cols-3">
        {[
          { label: "Spend this month", value: usd(summary.totalCostUsd) },
          { label: "Requests", value: summary.totalRequests.toLocaleString() },
          { label: "Tokens", value: summary.totalTokens.toLocaleString() },
        ].map((s) => (
          <div key={s.label} className="bg-[var(--color-paper-raised)] p-4">
            <dt className="section-label">{s.label}</dt>
            <dd className="mt-1 font-mono text-2xl text-[var(--color-ink)]">{s.value}</dd>
          </div>
        ))}
      </dl>

      {/* Recommendation (Pro) */}
      {recommendation && (
        <div className="border-l-2 border-[var(--color-accent)] bg-[var(--color-accent-soft)] px-4 py-3">
          <p className="text-sm text-[var(--color-ink)]">
            <span className="font-semibold">Cost tip:</span> switching your top model{" "}
            <span className="font-mono">{recommendation.from}</span> to{" "}
            <span className="font-mono">{recommendation.to}</span> could cut blended price by{" "}
            <span className="font-semibold">{recommendation.savingsPct.toFixed(0)}%</span>.{" "}
            <Link href="/leaderboard" className="text-[var(--color-accent)] hover:underline">
              Compare on the leaderboard →
            </Link>
          </p>
        </div>
      )}

      {/* Spend chart */}
      <section className="section-rule">
        <h2 className="section-label mb-3">Daily spend (30 days)</h2>
        <SpendChart data={series} />
      </section>

      {/* By model */}
      <section className="section-rule">
        <h2 className="section-label mb-3">Spend by model (this month)</h2>
        {byModel.length === 0 ? (
          <p className="py-3 text-sm text-[var(--color-ink-muted)]">No requests yet.</p>
        ) : (
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-[var(--color-rule-strong)]">
                <th className="section-label py-2 font-normal">Model</th>
                <th className="section-label py-2 font-normal">Provider</th>
                <th className="section-label py-2 text-right font-normal">Requests</th>
                <th className="section-label py-2 text-right font-normal">Spend</th>
              </tr>
            </thead>
            <tbody>
              {byModel.map((m) => (
                <tr key={m.model} className="border-b border-[var(--color-rule)] last:border-b-0">
                  <td className="py-2 font-mono text-sm text-[var(--color-ink)]">{m.model}</td>
                  <td className="py-2 text-sm text-[var(--color-ink-muted)]">{m.provider}</td>
                  <td className="py-2 text-right font-mono text-sm">{m.requests}</td>
                  <td className="py-2 text-right font-mono text-sm">{usd(m.costUsd)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {/* Recent requests */}
      <section className="section-rule">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="section-label">Recent requests</h2>
          <Link href="/usage" className="text-sm text-[var(--color-accent)] hover:underline">
            All usage →
          </Link>
        </div>
        {logs.length === 0 ? (
          <div className="rounded-[var(--radius-md)] border border-dashed border-[var(--color-rule)] py-10 text-center text-sm text-[var(--color-ink-muted)]">
            No requests yet. Point your OpenAI client at Atlas to get started —{" "}
            <Link href="/keys" className="text-[var(--color-accent)] hover:underline">
              create an API key
            </Link>
            .
          </div>
        ) : (
          <table className="w-full text-left">
            <tbody>
              {logs.map((l) => (
                <tr key={l.id} className="border-b border-[var(--color-rule)] last:border-b-0">
                  <td className="py-2 font-mono text-xs text-[var(--color-ink-faint)]">
                    {new Date(l.createdAt).toLocaleString()}
                  </td>
                  <td className="py-2 font-mono text-sm text-[var(--color-ink)]">{l.model}</td>
                  <td className="py-2 text-right font-mono text-xs text-[var(--color-ink-muted)]">
                    {(l.promptTokens + l.completionTokens).toLocaleString()} tok
                  </td>
                  <td className="py-2 text-right font-mono text-sm">{usd(Number(l.costUsd))}</td>
                  <td className="py-2 pl-3 text-right font-mono text-xs text-[var(--color-ink-faint)]">
                    {l.status}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  )
}
