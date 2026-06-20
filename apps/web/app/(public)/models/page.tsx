import { ModelCard } from "@/components/model/model-card"
import { listModels } from "@/lib/db/models"
import { getCurrentPricing } from "@/lib/db/pricing"
import { getDb, modelsTable } from "@of-fandom/db"
import type { AnyPgDb } from "@of-fandom/db"
import { isNull } from "drizzle-orm"
import type { Metadata, Route } from "next"
import Link from "next/link"

export const revalidate = 3600

export const metadata: Metadata = {
  title: "Browse Models",
  description:
    "Every notable AI model with cited specs, pricing, and lifecycle status. Filter by lab and status.",
}

type PageProps = {
  searchParams: Promise<{ lab?: string; status?: string }>
}

export default async function ModelsPage({ searchParams }: PageProps) {
  const { lab, status: rawStatus } = await searchParams
  const status =
    rawStatus === "active" || rawStatus === "deprecated" || rawStatus === "retired"
      ? rawStatus
      : undefined

  const db = getDb() as unknown as AnyPgDb

  const [result, allLabsRows] = await Promise.all([
    listModels(db, {
      limit: 100,
      ...(status !== undefined && { status }),
      ...(lab !== undefined && { lab }),
    }),
    db
      .selectDistinct({ lab: modelsTable.lab })
      .from(modelsTable)
      .where(isNull(modelsTable.deletedAt)),
  ])

  const labs = allLabsRows.map((r) => r.lab).sort()

  const withPricing = await Promise.all(
    result.models.map(async (m) => {
      const current = await getCurrentPricing(db, m.id)
      return {
        ...m,
        inputPerMtok: current?.inputPerMtok ?? null,
        outputPerMtok: current?.outputPerMtok ?? null,
      }
    }),
  )

  function filterHref(nextLab?: string, nextStatus?: string) {
    const params = new URLSearchParams()
    if (nextLab) params.set("lab", nextLab)
    if (nextStatus) params.set("status", nextStatus)
    const qs = params.toString()
    return (qs ? `/models?${qs}` : "/models") as Route
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <h1 className="font-display text-4xl text-[var(--color-ink)] sm:text-5xl">Models</h1>
        <p className="mt-2 text-[var(--color-ink-muted)]">
          {withPricing.length} model{withPricing.length !== 1 ? "s" : ""}, every spec cited to lab
          documentation.
        </p>
      </div>

      {/* Lab filter */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="section-label mr-2">Lab</span>
        <Link
          href={filterHref(undefined, status)}
          className={`rounded-[var(--radius-sm)] border px-3 py-1 font-mono text-xs transition-colors ${
            !lab
              ? "border-[var(--color-rule-strong)] bg-[var(--color-ink)] text-[var(--color-paper)]"
              : "border-[var(--color-rule)] text-[var(--color-ink-muted)] hover:border-[var(--color-rule-strong)]"
          }`}
        >
          All
        </Link>
        {labs.map((l) => (
          <Link
            key={l}
            href={filterHref(l === lab ? undefined : l, status)}
            className={`rounded-[var(--radius-sm)] border px-3 py-1 font-mono text-xs transition-colors ${
              lab === l
                ? "border-[var(--color-rule-strong)] bg-[var(--color-ink)] text-[var(--color-paper)]"
                : "border-[var(--color-rule)] text-[var(--color-ink-muted)] hover:border-[var(--color-rule-strong)]"
            }`}
          >
            {l}
          </Link>
        ))}
      </div>

      {/* Status filter */}
      <div className="mb-8 flex flex-wrap items-center gap-2">
        <span className="section-label mr-2">Status</span>
        {(
          [
            { value: undefined, label: "All" },
            { value: "active", label: "Active" },
            { value: "deprecated", label: "Deprecated" },
            { value: "retired", label: "Retired" },
          ] as const
        ).map(({ value, label }) => (
          <Link
            key={label}
            href={filterHref(lab, value)}
            className={`rounded-[var(--radius-sm)] border px-3 py-1 font-mono text-xs transition-colors ${
              status === value
                ? "border-[var(--color-rule-strong)] bg-[var(--color-ink)] text-[var(--color-paper)]"
                : "border-[var(--color-rule)] text-[var(--color-ink-muted)] hover:border-[var(--color-rule-strong)]"
            }`}
          >
            {label}
          </Link>
        ))}
      </div>

      {withPricing.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {withPricing.map((m) => (
            <ModelCard
              key={m.id}
              slug={m.slug}
              name={m.name}
              lab={m.lab}
              status={m.status}
              contextWindow={m.contextWindow}
              inputPerMtok={m.inputPerMtok}
              outputPerMtok={m.outputPerMtok}
            />
          ))}
        </div>
      ) : (
        <div className="py-20 text-center">
          <p className="text-[var(--color-ink-muted)]">No models match this filter.</p>
        </div>
      )}
    </div>
  )
}
