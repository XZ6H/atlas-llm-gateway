import { ProvidersPanel } from "@/components/dashboard/providers-panel"
import { getCurrentUser } from "@/lib/auth/user-session"
import { listCredentials } from "@/lib/db/credentials"
import { getDb } from "@of-fandom/db"
import type { AnyPgDb } from "@of-fandom/db"

export const dynamic = "force-dynamic"
export const metadata = { title: "Provider Keys" }

export default async function ProvidersPage() {
  const user = await getCurrentUser()
  if (!user) return null
  const db = getDb() as unknown as AnyPgDb
  const creds = await listCredentials(db, user.id)

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl text-[var(--color-ink)]">Provider Keys</h1>
        <p className="mt-2 text-sm text-[var(--color-ink-muted)]">
          Bring your own provider keys. They're encrypted at rest and used only to forward your
          calls — we never see your provider bill.
        </p>
      </div>
      <ProvidersPanel
        credentials={creds.map((c) => ({
          id: c.id,
          provider: c.provider,
          label: c.label,
          last4: c.last4,
        }))}
      />
    </div>
  )
}
