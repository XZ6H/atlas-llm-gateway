import { KeysPanel } from "@/components/dashboard/keys-panel"
import { getCurrentUser } from "@/lib/auth/user-session"
import { listApiKeys } from "@/lib/db/api-keys"
import { planLimits } from "@/lib/gateway/plans"
import type { Plan } from "@/lib/schemas/account"
import { getDb } from "@of-fandom/db"
import type { AnyPgDb } from "@of-fandom/db"

export const dynamic = "force-dynamic"
export const metadata = { title: "API Keys" }

export default async function KeysPage() {
  const user = await getCurrentUser()
  if (!user) return null
  const db = getDb() as unknown as AnyPgDb
  const keys = await listApiKeys(db, user.id)
  const limits = planLimits(user.plan as Plan)

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl text-[var(--color-ink)]">API Keys</h1>
        <p className="mt-2 text-sm text-[var(--color-ink-muted)]">
          Use an Atlas key as your OpenAI <code className="font-mono">api_key</code>, with base URL{" "}
          <code className="font-mono">{"{site}"}/api/v1</code>.
        </p>
      </div>
      <KeysPanel
        keys={keys.map((k) => ({
          id: k.id,
          prefix: k.prefix,
          last4: k.last4,
          label: k.label,
          budgetUsdMonthly: k.budgetUsdMonthly,
          revokedAt: k.revokedAt,
          lastUsedAt: k.lastUsedAt,
        }))}
        budgetsEnabled={limits.budgets}
      />
    </div>
  )
}
