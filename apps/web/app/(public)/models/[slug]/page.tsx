import { GatewayCta } from "@/components/layout/gateway-cta"
import { BenchmarkList } from "@/components/model/benchmark-list"
import { FactsList } from "@/components/model/facts-list"
import { LifecycleBanner } from "@/components/model/lifecycle-banner"
import { PricingTable } from "@/components/model/pricing-table"
import { SpecSheet } from "@/components/model/spec-sheet"
import { NewsStrip } from "@/components/news/news-strip"
import { CiteLink } from "@/components/ui/cite-link"
import { StatusBadge } from "@/components/ui/status-badge"
import { getBenchmarksForModel } from "@/lib/db/benchmarks"
import { getFactsForModel } from "@/lib/db/facts"
import { getModelBySlug } from "@/lib/db/models"
import { getNewsForModel } from "@/lib/db/news"
import { getPricingForModel } from "@/lib/db/pricing"
import { getDb } from "@of-fandom/db"
import type { AnyPgDb } from "@of-fandom/db"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

export const revalidate = 3600

type PageProps = { params: Promise<{ slug: string }> }

async function getModelProfile(slug: string) {
  const db = getDb() as unknown as AnyPgDb
  const model = await getModelBySlug(db, slug)
  if (!model) return null

  const [pricing, benchmarks, facts, recentNews, migrationTarget] = await Promise.all([
    getPricingForModel(db, model.id),
    getBenchmarksForModel(db, model.id),
    getFactsForModel(db, model.id),
    getNewsForModel(db, model.id, { limit: 3 }),
    model.migrationTargetSlug ? getModelBySlug(db, model.migrationTargetSlug) : null,
  ])

  return { ...model, pricing, benchmarks, facts, recentNews, migrationTarget }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const model = await getModelProfile(slug)
  if (!model) notFound()

  const ogUrl = `/api/og?slug=${encodeURIComponent(slug)}`
  const description =
    model.summary ?? `Cited specs, pricing, and benchmarks for ${model.name} by ${model.lab}.`

  return {
    title: `${model.name} — Specs, Pricing & Benchmarks`,
    description,
    openGraph: {
      title: model.name,
      description,
      images: [{ url: ogUrl, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title: model.name,
      images: [ogUrl],
    },
  }
}

function Section({
  title,
  children,
  testId,
}: { title: string; children: React.ReactNode; testId?: string }) {
  return (
    <section data-testid={testId} className="section-rule">
      <h2 className="section-label mb-4">{title}</h2>
      {children}
    </section>
  )
}

export default async function ModelProfilePage({ params }: PageProps) {
  const { slug } = await params
  const model = await getModelProfile(slug)
  if (!model) notFound()

  const currentPricing = model.pricing[0]

  // JSON-LD structured data
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: model.name,
    applicationCategory: "AI Model",
    description: model.summary ?? undefined,
    datePublished: model.releaseDate ?? undefined,
    author: { "@type": "Organization", name: model.lab },
    ...(currentPricing && {
      offers: {
        "@type": "Offer",
        price: Number(currentPricing.inputPerMtok),
        priceCurrency: "USD",
        description: "API input price per million tokens",
      },
    }),
  }

  return (
    <>
      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD structured data is server-serialized from trusted DB values, not user input
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Profile header */}
      <div className="dot-grid border-b border-[var(--color-rule)]">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          {/* Breadcrumb */}
          <nav className="mb-8 flex items-center gap-2 font-mono text-xs text-[var(--color-ink-faint)]">
            <Link href="/" className="hover:text-[var(--color-ink)] transition-colors">
              Atlas
            </Link>
            <span>/</span>
            <Link href="/models" className="hover:text-[var(--color-ink)] transition-colors">
              Models
            </Link>
            <span>/</span>
            <span className="text-[var(--color-ink)]">{model.slug}</span>
          </nav>

          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
            <span className="section-label">{model.lab}</span>
            <StatusBadge status={model.status} />
            {model.apiModelId && (
              <code className="rounded-[var(--radius-sm)] bg-[var(--color-paper-sunken)] px-2 py-0.5 font-mono text-xs text-[var(--color-ink-muted)]">
                {model.apiModelId}
              </code>
            )}
          </div>

          <h1 className="mt-3 font-display text-4xl text-[var(--color-ink)] sm:text-5xl">
            {model.name}
          </h1>

          {model.summary && (
            <p
              data-testid="model-summary"
              className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--color-ink-muted)]"
            >
              {model.summary}
              <CiteLink href={model.announcementUrl} />
            </p>
          )}
        </div>
      </div>

      {/* Body: sidebar + content */}
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <LifecycleBanner
          status={model.status}
          deprecationDate={model.deprecationDate}
          retirementDate={model.retirementDate}
          migrationTargetSlug={model.migrationTargetSlug}
          migrationTargetName={model.migrationTarget?.name ?? model.migrationTargetSlug}
          sourceUrl={model.lifecycleSourceUrl}
        />

        <div className="mt-8 flex flex-col gap-10 lg:flex-row lg:gap-12">
          {/* Left sidebar: the spec sheet */}
          <aside className="lg:w-72 lg:shrink-0">
            <SpecSheet
              apiModelId={model.apiModelId}
              releaseDate={model.releaseDate}
              knowledgeCutoff={model.knowledgeCutoff}
              contextWindow={model.contextWindow}
              maxOutput={model.maxOutput}
              modalitiesIn={model.modalitiesIn}
              modalitiesOut={model.modalitiesOut}
              license={model.license}
              docsUrl={model.docsUrl}
              announcementUrl={model.announcementUrl}
            />
          </aside>

          {/* Right main content */}
          <main className="flex min-w-0 flex-1 flex-col gap-12">
            <Section title="Pricing" testId="pricing-section">
              <PricingTable snapshots={model.pricing} />
            </Section>

            <Section title="Published benchmarks" testId="benchmarks-section">
              <BenchmarkList scores={model.benchmarks} />
            </Section>

            {model.facts.length > 0 && (
              <Section title="Facts & changelog" testId="facts-section">
                <FactsList facts={model.facts} />
              </Section>
            )}

            {model.recentNews.length > 0 && (
              <div data-testid="news-section">
                <NewsStrip articles={model.recentNews} heading={`${model.name} in the news`} />
              </div>
            )}

            <GatewayCta model={model.name} />
          </main>
        </div>
      </div>
    </>
  )
}
