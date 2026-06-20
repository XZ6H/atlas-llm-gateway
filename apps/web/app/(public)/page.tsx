import { GatewayCta } from "@/components/layout/gateway-cta"
import { LeaderboardPreview } from "@/components/leaderboard/leaderboard-preview"
import { ModelCard } from "@/components/model/model-card"
import { getLeaderboard } from "@/lib/db/leaderboard"
import { listModels } from "@/lib/db/models"
import { getPricingForModel } from "@/lib/db/pricing"
import { getDb } from "@of-fandom/db"
import type { AnyPgDb } from "@of-fandom/db"
import Link from "next/link"

export const revalidate = 3600

// Default integration: async logging. Your calls go straight to the provider —
// Atlas is never in your request path (ADR-010). Proxy mode is opt-in.
const QUICKSTART = `# Your app calls the provider directly with YOUR key.
# Atlas is never in the request path — if we're down, you're unaffected.
resp = openai.chat.completions.create(model="gpt-5.5", messages=…)

# Then fire the usage to Atlas, off the critical path:
requests.post(
    "https://atlas.dev/api/v1/logs",
    headers={"Authorization": "Bearer atlas_sk_…"},
    json={"model": "gpt-5.5",
          "promptTokens": resp.usage.prompt_tokens,
          "completionTokens": resp.usage.completion_tokens},
)
# exact cost from cited pricing shows up in your dashboard`

async function getHomepageData() {
  const db = getDb() as unknown as AnyPgDb
  const [modelsResult, priceIndex] = await Promise.all([
    listModels(db, { limit: 100 }),
    getLeaderboard(db, { limit: 5, sort: "inputPrice" }),
  ])

  const latestModels = [...modelsResult.models]
    .filter((m) => m.releaseDate)
    .sort((a, b) => (b.releaseDate ?? "").localeCompare(a.releaseDate ?? ""))
    .slice(0, 4)

  const withPricing = await Promise.all(
    latestModels.map(async (m) => {
      const [current] = await getPricingForModel(db, m.id)
      return {
        ...m,
        inputPerMtok: current?.inputPerMtok ?? null,
        outputPerMtok: current?.outputPerMtok ?? null,
      }
    }),
  )

  return {
    latestModels: withPricing,
    priceIndex: priceIndex.map((e) => ({
      rank: e.rank,
      slug: e.slug,
      name: e.name,
      lab: e.lab,
      inputPerMtok: e.inputPerMtok,
      outputPerMtok: e.outputPerMtok,
    })),
    totalModels: modelsResult.models.length,
  }
}

export default async function HomePage() {
  const { latestModels, priceIndex, totalModels } = await getHomepageData()

  return (
    <>
      {/* Gateway hero */}
      <section className="dot-grid border-b border-[var(--color-rule)]">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:py-24">
          <div>
            <p className="section-label mb-6">LLM cost observability · open source</p>
            <h1 className="font-display text-5xl leading-[1.05] text-[var(--color-ink)] sm:text-6xl">
              See every dollar
              <br />
              your LLMs spend.
              <br />
              <em className="text-[var(--color-accent)]">Off</em> your critical path.
            </h1>
            <p className="mt-6 max-w-md text-lg text-[var(--color-ink-muted)]">
              Drop in one log call — your requests still go straight to the provider, so we can
              never break your app. Get exact per-request cost from continuously cited pricing,
              spend by model, and cheaper-model alerts. Want hard budget enforcement? Flip to
              proxy mode. Self-host the whole thing.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/signup"
                className="rounded-[var(--radius-md)] bg-[var(--color-ink)] px-6 py-3 text-sm font-semibold text-[var(--color-paper)] transition-opacity hover:opacity-85"
              >
                Start free
              </Link>
              <Link
                href="/pricing"
                className="rounded-[var(--radius-md)] border border-[var(--color-rule-strong)] px-6 py-3 text-sm font-semibold text-[var(--color-ink)] transition-colors hover:bg-[var(--color-paper-raised)]"
              >
                See pricing →
              </Link>
            </div>
            <dl className="mt-12 flex gap-10 border-t border-[var(--color-rule)] pt-5">
              <div>
                <dt className="section-label">Providers</dt>
                <dd className="mt-1 font-mono text-2xl text-[var(--color-ink)]">7</dd>
              </div>
              <div>
                <dt className="section-label">Models priced</dt>
                <dd className="mt-1 font-mono text-2xl text-[var(--color-ink)]">{totalModels}</dd>
              </div>
              <div>
                <dt className="section-label">In your request path</dt>
                <dd className="mt-1 font-mono text-2xl text-[var(--color-accent)]">never</dd>
              </div>
            </dl>
          </div>

          <div className="flex flex-col justify-center">
            <div className="overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-rule-strong)] bg-[var(--color-ink)]">
              <div className="flex items-center gap-2 border-b border-white/10 px-4 py-2">
                <span className="font-mono text-[0.625rem] uppercase tracking-wider text-white/50">
                  drop-in · 3 lines
                </span>
              </div>
              <pre className="overflow-x-auto px-4 py-4 font-mono text-[0.8rem] leading-relaxed text-[#e6e6e6]">
                <code>{QUICKSTART}</code>
              </pre>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-16 px-4 py-14 sm:px-6">
        {/* How it works */}
        <section className="section-rule">
          <h2 className="section-label mb-6">How it works</h2>
          <ol className="grid gap-6 sm:grid-cols-3">
            {[
              [
                "1",
                "Log, don't proxy",
                "Add one fire-and-forget log call after your provider request. Your traffic never routes through us — an Atlas outage can't touch your app.",
              ],
              [
                "2",
                "Priced from cited data",
                "We compute exact per-request cost from continuously cited pricing — the same sourced numbers behind the wiki — not a stale hardcoded table.",
              ],
              [
                "3",
                "See & control spend",
                "Spend by model and key, cheaper-model alerts, and per-key budgets. Need hard enforcement? Opt into proxy mode. Or self-host it all.",
              ],
            ].map(([n, title, body]) => (
              <li key={n} className="flex flex-col gap-2">
                <span className="font-mono text-2xl text-[var(--color-accent)]">{n}</span>
                <span className="font-display text-lg text-[var(--color-ink)]">{title}</span>
                <span className="text-sm text-[var(--color-ink-muted)]">{body}</span>
              </li>
            ))}
          </ol>
        </section>

        {/* Proof: the cited pricing engine behind the gateway */}
        {priceIndex.length > 0 && <LeaderboardPreview entries={priceIndex} />}

        {latestModels.length > 0 && (
          <section data-testid="latest-models" className="section-rule">
            <div className="mb-4 flex items-baseline justify-between">
              <h2 className="section-label">Latest models — all routable</h2>
              <Link href="/models" className="text-sm text-[var(--color-accent)] hover:underline">
                Browse all →
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {latestModels.map((m) => (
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
          </section>
        )}

        <GatewayCta />
      </div>
    </>
  )
}
