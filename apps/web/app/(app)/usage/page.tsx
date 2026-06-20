import { getCurrentUser } from "@/lib/auth/user-session"
import { recentLogs } from "@/lib/db/request-logs"
import { getDb } from "@of-fandom/db"
import type { AnyPgDb } from "@of-fandom/db"

export const dynamic = "force-dynamic"
export const metadata = { title: "Usage" }

function usd(n: number): string {
  return n < 1 ? `$${n.toFixed(4)}` : `$${n.toFixed(2)}`
}

export default async function UsagePage() {
  const user = await getCurrentUser()
  if (!user) return null
  const db = getDb() as unknown as AnyPgDb
  const logs = await recentLogs(db, user.id, 200)

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-3xl text-[var(--color-ink)]">Usage</h1>

      {logs.length === 0 ? (
        <div className="rounded-[var(--radius-md)] border border-dashed border-[var(--color-rule)] py-12 text-center text-sm text-[var(--color-ink-muted)]">
          No requests logged yet.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left" data-testid="usage-table">
            <thead>
              <tr className="border-b-2 border-[var(--color-rule-strong)]">
                <th className="section-label py-2 font-normal">Time</th>
                <th className="section-label py-2 font-normal">Model</th>
                <th className="section-label py-2 font-normal">Provider</th>
                <th className="section-label py-2 text-right font-normal">Prompt</th>
                <th className="section-label py-2 text-right font-normal">Completion</th>
                <th className="section-label py-2 text-right font-normal">Latency</th>
                <th className="section-label py-2 text-right font-normal">Cost</th>
                <th className="section-label py-2 text-right font-normal">Status</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id} className="border-b border-[var(--color-rule)] last:border-b-0">
                  <td className="py-2 font-mono text-xs text-[var(--color-ink-faint)]">
                    {new Date(l.createdAt).toLocaleString()}
                  </td>
                  <td className="py-2 font-mono text-sm text-[var(--color-ink)]">{l.model}</td>
                  <td className="py-2 text-sm text-[var(--color-ink-muted)]">{l.provider}</td>
                  <td className="py-2 text-right font-mono text-sm">
                    {l.promptTokens.toLocaleString()}
                  </td>
                  <td className="py-2 text-right font-mono text-sm">
                    {l.completionTokens.toLocaleString()}
                  </td>
                  <td className="py-2 text-right font-mono text-xs text-[var(--color-ink-muted)]">
                    {l.latencyMs}ms
                  </td>
                  <td className="py-2 text-right font-mono text-sm">{usd(Number(l.costUsd))}</td>
                  <td className="py-2 text-right font-mono text-xs text-[var(--color-ink-faint)]">
                    {l.status}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
