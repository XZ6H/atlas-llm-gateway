import { CiteLink } from "@/components/ui/cite-link"
import { StatusBadge } from "@/components/ui/status-badge"
import { getBenchmarksForModel } from "@/lib/db/benchmarks"
import { getModelBySlug, listModels } from "@/lib/db/models"
import { getCurrentPricing } from "@/lib/db/pricing"
import { formatContext, formatDate, formatPrice } from "@/lib/utils/format"
import { getDb } from "@of-fandom/db"
import type { AnyPgDb } from "@of-fandom/db"
import type { Metadata } from "next"
import Link from "next/link"

export const revalidate = 3600

type PageProps = {
  searchParams: Promise<{ a?: string; b?: string }>
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const { a, b } = await searchParams
  if (a && b) {
    const db = getDb() as unknown as AnyPgDb
    const [modelA, modelB] = await Promise.all([getModelBySlug(db, a), getModelBySlug(db, b)])
    if (modelA && modelB) {
      return {
        title: `${modelA.name} vs ${modelB.name} — Pricing, Context & Benchmarks`,
        description: `Side-by-side cited comparison of ${modelA.name} and ${modelB.name}: API pricing, context windows, benchmark scores, and lifecycle status.`,
      }
    }
  }
  return {
    title: "Compare Models",
    description: "Side-by-side cited comparison of AI model pricing, specs, and benchmarks.",
  }
}

async function loadSide(db: AnyPgDb, slug: string | undefined) {
  if (!slug) return null
  const model = await getModelBySlug(db, slug)
  if (!model) return null
  const [pricing, benchmarks] = await Promise.all([
    getCurrentPricing(db, model.id),
    getBenchmarksForModel(db, model.id),
  ])
  return { ...model, currentPricing: pricing, benchmarks }
}

type Side = NonNullable<Awaited<ReturnType<typeof loadSide>>>

function CompareRow({ label, a, b }: { label: string; a: React.ReactNode; b: React.ReactNode }) {
  return (
    <tr className="border-b border-[var(--color-rule)] last:border-b-0">
      <th className="w-40 py-3 pr-4 text-left text-xs font-normal text-[var(--color-ink-muted)] align-baseline">
        {label}
      </th>
      <td className="py-3 pr-6 font-mono text-sm text-[var(--color-ink)] align-baseline">{a}</td>
      <td className="py-3 font-mono text-sm text-[var(--color-ink)] align-baseline">{b}</td>
    </tr>
  )
}

function benchmarkMap(side: Side) {
  return new Map(side.benchmarks.map((s) => [s.benchmark, s]))
}

export default async function ComparePage({ searchParams }: PageProps) {
  const { a, b } = await searchParams
  const db = getDb() as unknown as AnyPgDb

  const [{ models: allModels }, sideA, sideB] = await Promise.all([
    listModels(db, { limit: 100 }),
    loadSide(db, a),
    loadSide(db, b),
  ])

  const sorted = [...allModels].sort((x, y) => x.name.localeCompare(y.name))
  const sharedBenchmarks =
    sideA && sideB ? [...benchmarkMap(sideA).keys()].filter((k) => benchmarkMap(sideB).has(k)) : []

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <h1 className="font-display text-4xl text-[var(--color-ink)] sm:text-5xl">Compare</h1>
        <p className="mt-2 text-[var(--color-ink-muted)]">
          Two models, side by side — every figure cited.
        </p>
      </div>

      {/* Pickers: plain GET form, no client JS needed */}
      <form
        method="get"
        className="mb-10 flex flex-wrap items-end gap-3"
        data-testid="compare-form"
      >
        <label className="flex flex-col gap-1.5">
          <span className="section-label">Model A</span>
          <select
            name="a"
            defaultValue={a ?? ""}
            className="rounded-[var(--radius-md)] border border-[var(--color-rule)] bg-[var(--color-paper-raised)] px-3 py-2 font-mono text-sm text-[var(--color-ink)]"
          >
            <option value="">Select…</option>
            {sorted.map((m) => (
              <option key={m.id} value={m.slug}>
                {m.name}
              </option>
            ))}
          </select>
        </label>

        <span className="pb-2 font-mono text-xs text-[var(--color-ink-faint)]">vs</span>

        <label className="flex flex-col gap-1.5">
          <span className="section-label">Model B</span>
          <select
            name="b"
            defaultValue={b ?? ""}
            className="rounded-[var(--radius-md)] border border-[var(--color-rule)] bg-[var(--color-paper-raised)] px-3 py-2 font-mono text-sm text-[var(--color-ink)]"
          >
            <option value="">Select…</option>
            {sorted.map((m) => (
              <option key={m.id} value={m.slug}>
                {m.name}
              </option>
            ))}
          </select>
        </label>

        <button
          type="submit"
          className="rounded-[var(--radius-md)] bg-[var(--color-ink)] px-5 py-2 text-sm font-semibold text-[var(--color-paper)] hover:opacity-85 transition-opacity"
        >
          Compare
        </button>
      </form>

      {sideA && sideB ? (
        <div data-testid="compare-table" className="section-rule">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b-2 border-[var(--color-rule-strong)]">
                <th className="w-40 py-3 pr-4" />
                {[sideA, sideB].map((side) => (
                  <th key={side.id} className="py-3 pr-6 text-left font-normal">
                    <Link
                      href={`/models/${side.slug}`}
                      className="font-display text-xl text-[var(--color-ink)] hover:text-[var(--color-accent)] transition-colors"
                    >
                      {side.name}
                    </Link>
                    <div className="mt-1 flex items-center gap-3">
                      <span className="text-xs text-[var(--color-ink-muted)]">{side.lab}</span>
                      <StatusBadge status={side.status} />
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <CompareRow
                label="Input $/Mtok"
                a={
                  sideA.currentPricing ? (
                    <>
                      {formatPrice(sideA.currentPricing.inputPerMtok)}
                      <CiteLink href={sideA.currentPricing.sourceUrl} />
                    </>
                  ) : (
                    "—"
                  )
                }
                b={
                  sideB.currentPricing ? (
                    <>
                      {formatPrice(sideB.currentPricing.inputPerMtok)}
                      <CiteLink href={sideB.currentPricing.sourceUrl} />
                    </>
                  ) : (
                    "—"
                  )
                }
              />
              <CompareRow
                label="Output $/Mtok"
                a={sideA.currentPricing ? formatPrice(sideA.currentPricing.outputPerMtok) : "—"}
                b={sideB.currentPricing ? formatPrice(sideB.currentPricing.outputPerMtok) : "—"}
              />
              <CompareRow
                label="Context window"
                a={formatContext(sideA.contextWindow)}
                b={formatContext(sideB.contextWindow)}
              />
              <CompareRow
                label="Max output"
                a={formatContext(sideA.maxOutput)}
                b={formatContext(sideB.maxOutput)}
              />
              <CompareRow
                label="Knowledge cutoff"
                a={sideA.knowledgeCutoff ?? "—"}
                b={sideB.knowledgeCutoff ?? "—"}
              />
              <CompareRow
                label="Released"
                a={formatDate(sideA.releaseDate)}
                b={formatDate(sideB.releaseDate)}
              />
              <CompareRow
                label="License"
                a={sideA.license === "open_weights" ? "open weights" : "proprietary"}
                b={sideB.license === "open_weights" ? "open weights" : "proprietary"}
              />
              {sharedBenchmarks.map((name) => {
                const sa = benchmarkMap(sideA).get(name)
                const sb = benchmarkMap(sideB).get(name)
                return (
                  <CompareRow
                    key={name}
                    label={name}
                    a={
                      sa ? (
                        <>
                          {Number(sa.score)}
                          <CiteLink href={sa.sourceUrl} />
                        </>
                      ) : (
                        "—"
                      )
                    }
                    b={
                      sb ? (
                        <>
                          {Number(sb.score)}
                          <CiteLink href={sb.sourceUrl} />
                        </>
                      ) : (
                        "—"
                      )
                    }
                  />
                )
              })}
            </tbody>
          </table>
          {sharedBenchmarks.length === 0 && (
            <p className="mt-4 text-xs text-[var(--color-ink-faint)]">
              No benchmark appears in both models&apos; published results, so none are compared.
            </p>
          )}
        </div>
      ) : (
        <div className="border border-dashed border-[var(--color-rule)] py-16 text-center rounded-[var(--radius-md)]">
          <p className="text-[var(--color-ink-muted)]">
            Pick two models to see pricing, specs, and shared benchmarks side by side.
          </p>
        </div>
      )}
    </div>
  )
}
