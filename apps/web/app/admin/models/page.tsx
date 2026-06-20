import { StatusBadge } from "@/components/ui/status-badge"
import { listModels } from "@/lib/db/models"
import { getDb } from "@of-fandom/db"
import type { AnyPgDb } from "@of-fandom/db"
import type { Metadata } from "next"
import Link from "next/link"

export const dynamic = "force-dynamic"

export const metadata: Metadata = { title: "Models" }

export default async function AdminModelsPage() {
  const db = getDb() as unknown as AnyPgDb
  const { models } = await listModels(db, { limit: 200 })

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-display text-2xl text-[var(--color-ink)]">
          Models
          <span className="ml-2 font-mono text-base text-[var(--color-ink-muted)]">
            {models.length}
          </span>
        </h1>
        <Link
          href="/admin/models/new"
          className="rounded-[var(--radius-md)] bg-[var(--color-ink)] px-4 py-2 text-sm font-semibold text-[var(--color-paper)] hover:opacity-85 transition-opacity"
        >
          + Add Model
        </Link>
      </div>

      <div className="divide-y divide-[var(--color-rule)] overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-rule)]">
        {models.map((m) => (
          <div
            key={m.id}
            className="flex items-center gap-4 bg-[var(--color-paper-raised)] px-4 py-3"
          >
            <div className="min-w-0 flex-1">
              <span className="font-medium text-[var(--color-ink)]">{m.name}</span>
              <span className="ml-2 font-mono text-xs text-[var(--color-ink-muted)]">{m.slug}</span>
            </div>
            <span className="hidden text-xs text-[var(--color-ink-muted)] sm:block">{m.lab}</span>
            <StatusBadge status={m.status} className="hidden sm:inline-flex" />
            <div className="flex shrink-0 gap-3">
              <Link
                href={`/admin/models/${m.slug}`}
                className="text-xs text-[var(--color-accent)] hover:underline"
              >
                Edit
              </Link>
              <Link
                href={`/models/${m.slug}`}
                target="_blank"
                className="text-xs text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-colors"
              >
                View ↗
              </Link>
            </div>
          </div>
        ))}
        {models.length === 0 && (
          <div className="px-4 py-8 text-center text-sm text-[var(--color-ink-muted)]">
            No models yet.{" "}
            <Link href="/admin/models/new" className="text-[var(--color-accent)] hover:underline">
              Add the first one.
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
