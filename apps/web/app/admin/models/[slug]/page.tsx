import { updateModelAction } from "@/lib/actions/models"
import { getBenchmarksForModel } from "@/lib/db/benchmarks"
import { getModelBySlug } from "@/lib/db/models"
import { getPricingForModel } from "@/lib/db/pricing"
import { formatDate, formatPrice } from "@/lib/utils/format"
import { getDb } from "@of-fandom/db"
import type { AnyPgDb } from "@of-fandom/db"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { ModelForm } from "../model-form"
import { AddBenchmarkForm } from "./add-benchmark-form"
import { AddPricingForm } from "./add-pricing-form"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Edit Model" }

type PageProps = { params: Promise<{ slug: string }> }

export default async function EditModelPage({ params }: PageProps) {
  const { slug } = await params
  const db = getDb() as unknown as AnyPgDb
  const model = await getModelBySlug(db, slug)
  if (!model) notFound()

  const [pricing, benchmarks] = await Promise.all([
    getPricingForModel(db, model.id),
    getBenchmarksForModel(db, model.id),
  ])

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="mb-6 font-display text-2xl text-[var(--color-ink)]">
        Edit <span className="font-mono text-lg text-[var(--color-ink-muted)]">{model.slug}</span>
      </h1>

      <ModelForm action={updateModelAction} initial={model} submitLabel="Save changes" />

      {/* Pricing snapshots */}
      <section className="section-rule mt-12 pt-4">
        <h2 className="section-label mb-4">Pricing snapshots (append-only)</h2>
        {pricing.length > 0 && (
          <ul className="mb-5 flex flex-col">
            {pricing.map((p) => (
              <li
                key={p.id}
                className="flex items-baseline gap-4 border-b border-[var(--color-rule)] py-2 font-mono text-xs text-[var(--color-ink-muted)] last:border-b-0"
              >
                <span>{formatDate(p.effectiveDate)}</span>
                <span className="text-[var(--color-ink)]">
                  {formatPrice(p.inputPerMtok)} / {formatPrice(p.outputPerMtok)}
                </span>
                <a
                  href={p.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ml-auto text-[var(--color-accent)] hover:underline"
                >
                  source ↗
                </a>
              </li>
            ))}
          </ul>
        )}
        <AddPricingForm modelId={model.id} />
      </section>

      {/* Benchmarks */}
      <section className="section-rule mt-12 pt-4">
        <h2 className="section-label mb-4">Benchmark scores</h2>
        {benchmarks.length > 0 && (
          <ul className="mb-5 flex flex-col">
            {benchmarks.map((b) => (
              <li
                key={b.id}
                className="flex items-baseline gap-4 border-b border-[var(--color-rule)] py-2 font-mono text-xs text-[var(--color-ink-muted)] last:border-b-0"
              >
                <span className="text-[var(--color-ink)]">{b.benchmark}</span>
                <span>{Number(b.score)}</span>
                <span>{b.selfReported ? "self-reported" : "independent"}</span>
                <a
                  href={b.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ml-auto text-[var(--color-accent)] hover:underline"
                >
                  source ↗
                </a>
              </li>
            ))}
          </ul>
        )}
        <AddBenchmarkForm modelId={model.id} />
      </section>
    </div>
  )
}
