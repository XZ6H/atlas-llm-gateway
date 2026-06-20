/**
 * Seeds the dev DB with the v1 model atlas: 12 flagship/lifecycle models,
 * pricing snapshots, facts, and news.
 * Run directly: DATABASE_URL=... npx tsx seed/index.ts (from packages/db)
 *
 * EDITORIAL NOTE (P-3, researched 2026-06-12): every price, date, and spec
 * figure below cites the source it was verified against — official lab
 * docs/announcements where available, reputable aggregators otherwise.
 * Unknown values are left null, never estimated. Pricing effective dates are
 * the launch date where published, else the verification date (2026-06-12).
 * Summaries are AI-drafted and seeded as summary_status: "ai_draft" — they
 * require human review in /admin/models/drafts before approval.
 * Benchmark scores are intentionally absent: no published number was verified
 * to citation standard during seeding (backlog B-6).
 */
import { createDb } from "../index"
import { factsTable, modelsTable, newsTable, pricingTable } from "../schema"
import { sql } from "drizzle-orm"

const db = createDb(process.env.DATABASE_URL ?? "")

// Source URLs used repeatedly
const ANTHROPIC_DOCS = "https://platform.claude.com/docs/en/about-claude/models/overview"
const ANTHROPIC_PRICING = "https://platform.claude.com/docs/en/pricing"
const ANTHROPIC_MIGRATION = "https://platform.claude.com/docs/en/about-claude/models/migration-guide"
const VERIFIED = "2026-06-12" // verification snapshot date for prices without a published effective date

const modelData = [
  // ── Anthropic ──────────────────────────────────────────────────────────
  {
    slug: "claude-fable-5",
    name: "Claude Fable 5",
    apiModelId: "claude-fable-5",
    lab: "Anthropic",
    family: "Claude",
    status: "active" as const,
    releaseDate: null,
    contextWindow: 1_000_000,
    maxOutput: 128_000,
    modalitiesIn: ["text", "image"],
    modalitiesOut: ["text"],
    license: "proprietary" as const,
    summary:
      "Anthropic's most capable generally available model and the first in the Mythos-class tier. Built for the most demanding reasoning and long-horizon agentic work, with a 1M-token context window and always-on thinking.",
    summaryStatus: "ai_draft" as const,
    announcementUrl: "https://www.anthropic.com/news/claude-fable-5-mythos-5",
    docsUrl: ANTHROPIC_DOCS,
  },
  {
    slug: "claude-opus-4-8",
    name: "Claude Opus 4.8",
    apiModelId: "claude-opus-4-8",
    lab: "Anthropic",
    family: "Claude",
    status: "active" as const,
    releaseDate: null,
    contextWindow: 1_000_000,
    maxOutput: 128_000,
    modalitiesIn: ["text", "image"],
    modalitiesOut: ["text"],
    license: "proprietary" as const,
    summary:
      "Anthropic's most capable Opus-tier model: highly autonomous, state-of-the-art on long-horizon agentic work, knowledge work, and memory, with a 1M-token context window at standard API pricing.",
    summaryStatus: "ai_draft" as const,
    announcementUrl: null,
    docsUrl: ANTHROPIC_DOCS,
  },
  {
    slug: "claude-sonnet-4-6",
    name: "Claude Sonnet 4.6",
    apiModelId: "claude-sonnet-4-6",
    lab: "Anthropic",
    family: "Claude",
    status: "active" as const,
    releaseDate: null,
    contextWindow: 1_000_000,
    maxOutput: 64_000,
    modalitiesIn: ["text", "image"],
    modalitiesOut: ["text"],
    license: "proprietary" as const,
    summary:
      "Anthropic's balance of speed and intelligence: adaptive thinking, a 1M-token context window, and 64K output, positioned between the Opus and Haiku tiers.",
    summaryStatus: "ai_draft" as const,
    announcementUrl: null,
    docsUrl: ANTHROPIC_DOCS,
  },
  {
    slug: "claude-haiku-4-5",
    name: "Claude Haiku 4.5",
    apiModelId: "claude-haiku-4-5-20251001",
    lab: "Anthropic",
    family: "Claude",
    status: "active" as const,
    releaseDate: "2025-10-01",
    contextWindow: 200_000,
    maxOutput: 64_000,
    modalitiesIn: ["text", "image"],
    modalitiesOut: ["text"],
    license: "proprietary" as const,
    summary:
      "Anthropic's fastest and most cost-effective model, aimed at simple and high-volume tasks. The dated API id marks its October 2025 snapshot.",
    summaryStatus: "ai_draft" as const,
    announcementUrl: null,
    docsUrl: ANTHROPIC_DOCS,
  },
  {
    slug: "claude-opus-4-1",
    name: "Claude Opus 4.1",
    apiModelId: "claude-opus-4-1-20250805",
    lab: "Anthropic",
    family: "Claude",
    status: "deprecated" as const,
    releaseDate: "2025-08-05",
    contextWindow: 200_000,
    maxOutput: 32_000,
    modalitiesIn: ["text", "image"],
    modalitiesOut: ["text"],
    license: "proprietary" as const,
    summary:
      "A 2025 Opus-generation model, now deprecated. Anthropic's migration guide directs existing integrations to Claude Opus 4.8 ahead of the announced August 2026 retirement.",
    summaryStatus: "ai_draft" as const,
    announcementUrl: null,
    docsUrl: ANTHROPIC_DOCS,
    retirementDate: "2026-08-05",
    migrationTargetSlug: "claude-opus-4-8",
    lifecycleSourceUrl: ANTHROPIC_MIGRATION,
  },
  {
    slug: "claude-sonnet-3-7",
    name: "Claude Sonnet 3.7",
    apiModelId: "claude-3-7-sonnet-20250219",
    lab: "Anthropic",
    family: "Claude",
    status: "retired" as const,
    releaseDate: "2025-02-19",
    contextWindow: 200_000,
    maxOutput: 64_000,
    modalitiesIn: ["text", "image"],
    modalitiesOut: ["text"],
    license: "proprietary" as const,
    summary:
      "Anthropic's first hybrid-reasoning Sonnet, introduced in February 2025 and retired in February 2026. API calls now return 404; Anthropic's drop-in replacement is Claude Sonnet 4.6.",
    summaryStatus: "ai_draft" as const,
    announcementUrl: null,
    docsUrl: ANTHROPIC_DOCS,
    retirementDate: "2026-02-19",
    migrationTargetSlug: "claude-sonnet-4-6",
    lifecycleSourceUrl: ANTHROPIC_MIGRATION,
  },

  // ── OpenAI ─────────────────────────────────────────────────────────────
  {
    slug: "gpt-5-5",
    name: "GPT-5.5",
    apiModelId: "gpt-5.5",
    lab: "OpenAI",
    family: "GPT",
    status: "active" as const,
    releaseDate: "2026-04-23",
    contextWindow: 1_050_000,
    maxOutput: 128_000,
    modalitiesIn: ["text", "image"],
    modalitiesOut: ["text"],
    license: "proprietary" as const,
    summary:
      "OpenAI's current frontier model, released in April 2026 with a 1M+ token context window. A separate GPT-5.5 Pro tier is offered at a substantially higher price point.",
    summaryStatus: "ai_draft" as const,
    announcementUrl: "https://openrouter.ai/openai/gpt-5.5",
    docsUrl: "https://developers.openai.com/api/docs/models/gpt-5.5",
  },
  {
    slug: "gpt-5-2",
    name: "GPT-5.2",
    apiModelId: "gpt-5.2",
    lab: "OpenAI",
    family: "GPT",
    status: "active" as const,
    releaseDate: "2025-12-10",
    contextWindow: 400_000,
    maxOutput: null,
    modalitiesIn: ["text", "image"],
    modalitiesOut: ["text"],
    license: "proprietary" as const,
    summary:
      "OpenAI's December 2025 frontier model for complex professional work, since superseded by GPT-5.5 but still served. OpenAI recommends GPT-5.5 for new work.",
    summaryStatus: "ai_draft" as const,
    announcementUrl: "https://openrouter.ai/openai/gpt-5.2",
    docsUrl: "https://platform.openai.com/docs/models/gpt-5.2",
  },

  // ── Google DeepMind ────────────────────────────────────────────────────
  {
    slug: "gemini-3-1-pro",
    name: "Gemini 3.1 Pro",
    apiModelId: "gemini-3.1-pro-preview",
    lab: "Google DeepMind",
    family: "Gemini",
    status: "active" as const,
    releaseDate: null,
    contextWindow: 1_000_000,
    maxOutput: null,
    modalitiesIn: ["text", "image", "audio", "video"],
    modalitiesOut: ["text"],
    license: "proprietary" as const,
    summary:
      "Google DeepMind's flagship Gemini, with a 1M-token context window and natively multimodal input. Pricing is tiered: requests above 200K input tokens bill at a higher rate.",
    summaryStatus: "ai_draft" as const,
    announcementUrl: null,
    docsUrl: "https://ai.google.dev/gemini-api/docs/pricing",
  },

  // ── DeepSeek ───────────────────────────────────────────────────────────
  {
    slug: "deepseek-v3-2",
    name: "DeepSeek-V3.2",
    apiModelId: "deepseek-chat",
    lab: "DeepSeek",
    family: "DeepSeek",
    status: "active" as const,
    releaseDate: null,
    contextWindow: 128_000,
    maxOutput: null,
    modalitiesIn: ["text"],
    modalitiesOut: ["text"],
    license: "open_weights" as const,
    summary:
      "DeepSeek's open-weights workhorse and one of the cheapest hosted frontier-class APIs. Still served as deepseek-chat, though DeepSeek's V4 lineup (April 2026) is now the lab's flagship.",
    summaryStatus: "ai_draft" as const,
    announcementUrl: null,
    docsUrl: "https://api-docs.deepseek.com/quick_start/pricing",
  },

  // ── xAI ────────────────────────────────────────────────────────────────
  {
    slug: "grok-4",
    name: "Grok 4",
    apiModelId: "grok-4",
    lab: "xAI",
    family: "Grok",
    status: "active" as const,
    releaseDate: "2025-07-09",
    contextWindow: 256_000,
    maxOutput: null,
    modalitiesIn: ["text", "image"],
    modalitiesOut: ["text"],
    license: "proprietary" as const,
    summary:
      "xAI's flagship reasoning model with a 256K context window. The Grok family also offers a Fast tier with a 2M-token context window at a fraction of the price.",
    summaryStatus: "ai_draft" as const,
    announcementUrl: "https://x.ai/news/grok-4",
    docsUrl: "https://docs.x.ai/docs/models",
  },

  // ── Meta ───────────────────────────────────────────────────────────────
  {
    slug: "llama-4-maverick",
    name: "Llama 4 Maverick",
    apiModelId: "meta-llama/Llama-4-Maverick-17B-128E-Instruct",
    lab: "Meta",
    family: "Llama",
    status: "active" as const,
    releaseDate: "2025-04-05",
    contextWindow: 1_000_000,
    maxOutput: null,
    modalitiesIn: ["text", "image"],
    modalitiesOut: ["text"],
    license: "open_weights" as const,
    summary:
      "Meta's natively multimodal open-weights MoE model: 17B active parameters across 128 experts (~400B total) with a 1M-token context window. No official first-party API pricing — it is priced by whichever host serves it.",
    summaryStatus: "ai_draft" as const,
    announcementUrl: "https://ai.meta.com/blog/llama-4-multimodal-intelligence/",
    docsUrl: "https://www.llama.com/models/llama-4/",
  },
]

// Pricing snapshots — open-weights models without official list pricing get none.
const pricingData: Record<
  string,
  {
    inputPerMtok: string
    outputPerMtok: string
    cachedInputPerMtok?: string | null
    effectiveDate: string
    sourceUrl: string
  }[]
> = {
  "claude-fable-5": [
    {
      inputPerMtok: "10",
      outputPerMtok: "50",
      effectiveDate: VERIFIED,
      sourceUrl: ANTHROPIC_PRICING,
    },
  ],
  "claude-opus-4-8": [
    {
      inputPerMtok: "5",
      outputPerMtok: "25",
      effectiveDate: VERIFIED,
      sourceUrl: ANTHROPIC_PRICING,
    },
  ],
  "claude-sonnet-4-6": [
    {
      inputPerMtok: "3",
      outputPerMtok: "15",
      effectiveDate: VERIFIED,
      sourceUrl: ANTHROPIC_PRICING,
    },
  ],
  "claude-haiku-4-5": [
    {
      inputPerMtok: "1",
      outputPerMtok: "5",
      effectiveDate: VERIFIED,
      sourceUrl: ANTHROPIC_PRICING,
    },
  ],
  "claude-opus-4-1": [
    {
      inputPerMtok: "15",
      outputPerMtok: "75",
      effectiveDate: "2025-08-05",
      sourceUrl: ANTHROPIC_PRICING,
    },
  ],
  "gpt-5-5": [
    {
      inputPerMtok: "5",
      outputPerMtok: "30",
      cachedInputPerMtok: "0.5",
      effectiveDate: "2026-04-23",
      sourceUrl: "https://openrouter.ai/openai/gpt-5.5",
    },
  ],
  "gpt-5-2": [
    {
      inputPerMtok: "1.75",
      outputPerMtok: "14",
      effectiveDate: "2025-12-10",
      sourceUrl: "https://openrouter.ai/openai/gpt-5.2",
    },
  ],
  "gemini-3-1-pro": [
    {
      inputPerMtok: "2",
      outputPerMtok: "12",
      effectiveDate: VERIFIED,
      sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    },
  ],
  "deepseek-v3-2": [
    {
      inputPerMtok: "0.28",
      outputPerMtok: "0.42",
      effectiveDate: VERIFIED,
      sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    },
  ],
  "grok-4": [
    {
      inputPerMtok: "3",
      outputPerMtok: "15",
      effectiveDate: VERIFIED,
      sourceUrl: "https://pricepertoken.com/pricing-page/model/xai-grok-4",
    },
  ],
}

const factsData: Record<
  string,
  { fact: string; category: "changelog" | "capability" | "trivia"; sourceUrl: string }[]
> = {
  "claude-fable-5": [
    {
      fact: "First model in Anthropic's Mythos-class tier; Claude Mythos 5 is the same underlying model offered to approved organizations through Project Glasswing.",
      category: "trivia",
      sourceUrl: "https://www.anthropic.com/news/claude-fable-5-mythos-5",
    },
    {
      fact: "Thinking is always on and the raw chain of thought is never returned — only readable summaries via the display parameter.",
      category: "capability",
      sourceUrl: ANTHROPIC_DOCS,
    },
  ],
  "claude-opus-4-1": [
    {
      fact: "Anthropic's migration guide names Claude Opus 4.8 as the drop-in replacement ahead of the 2026-08-05 retirement.",
      category: "changelog",
      sourceUrl: ANTHROPIC_MIGRATION,
    },
  ],
  "gpt-5-5": [
    {
      fact: "Prompts above 272K input tokens are billed at 2x input and 1.5x output for the full session.",
      category: "capability",
      sourceUrl: "https://openrouter.ai/openai/gpt-5.5",
    },
  ],
  "gemini-3-1-pro": [
    {
      fact: "Long-context surcharge: input/output pricing rises from $2/$12 to $4/$18 per Mtok for requests above 200K input tokens.",
      category: "capability",
      sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    },
  ],
  "llama-4-maverick": [
    {
      fact: "Sibling model Llama 4 Scout shipped with a 10M-token context window, the largest of any open-weights model at release.",
      category: "trivia",
      sourceUrl: "https://ai.meta.com/blog/llama-4-multimodal-intelligence/",
    },
    {
      fact: "First Llama built on a mixture-of-experts architecture: 17B active parameters, 128 experts, ~400B total.",
      category: "capability",
      sourceUrl: "https://ai.meta.com/blog/llama-4-multimodal-intelligence/",
    },
  ],
}

const newsData: {
  slug: string | null
  title: string
  summary: string
  url: string
  source: string
  sentiment: "positive" | "neutral" | "negative"
  publishedAt: Date
}[] = [
  {
    slug: "llama-4-maverick",
    title: "The Llama 4 herd: The beginning of a new era of natively multimodal AI innovation",
    summary:
      "Meta releases Llama 4 Scout and Maverick as open-weights, natively multimodal MoE models.",
    url: "https://ai.meta.com/blog/llama-4-multimodal-intelligence/",
    source: "Meta AI",
    sentiment: "positive",
    publishedAt: new Date("2025-04-05"),
  },
  {
    slug: "gpt-5-5",
    title: "GPT-5.5 launch: OpenAI ships its April 2026 frontier model",
    summary: "OpenAI releases GPT-5.5 with a 1M+ context window; API access followed a day later.",
    url: "https://tech-insider.org/gpt-5-5-launch-openai-april-23-terminal-bench-2026/",
    source: "Tech Insider",
    sentiment: "positive",
    publishedAt: new Date("2026-04-23"),
  },
  {
    slug: null,
    title: "DeepSeek V4 arrives, replacing the V3.2/R1 lineup",
    summary:
      "DeepSeek's V4 family lands with Flash and Pro tiers, superseding V3.2 and R1 as the lab's flagships.",
    url: "https://www.cloudzero.com/blog/deepseek-pricing/",
    source: "CloudZero",
    sentiment: "neutral",
    publishedAt: new Date("2026-04-24"),
  },
]

async function seed() {
  await db.execute(
    sql`TRUNCATE TABLE news_articles, model_facts, benchmark_scores, pricing_snapshots, models CASCADE`,
  )

  const inserted = await db.insert(modelsTable).values(modelData).returning()
  const bySlug = Object.fromEntries(inserted.map((m) => [m.slug, m]))
  console.log(`Inserted ${inserted.length} models`)

  const pricing = Object.entries(pricingData).flatMap(([slug, snaps]) => {
    const model = bySlug[slug]
    if (!model) return []
    return snaps.map((s) => ({ ...s, modelId: model.id }))
  })
  await db.insert(pricingTable).values(pricing)
  console.log(`Inserted ${pricing.length} pricing snapshots`)

  const facts = Object.entries(factsData).flatMap(([slug, items]) => {
    const model = bySlug[slug]
    if (!model) return []
    return items.map((f) => ({ ...f, modelId: model.id, verified: true }))
  })
  await db.insert(factsTable).values(facts)
  console.log(`Inserted ${facts.length} facts`)

  const news = newsData.map(({ slug, ...article }) => ({
    ...article,
    modelId: slug ? (bySlug[slug]?.id ?? null) : null,
  }))
  await db.insert(newsTable).values(news)
  console.log(`Inserted ${news.length} news articles`)

  console.log("\nSeed complete ✓")
  process.exit(0)
}

seed().catch((e) => {
  console.error("Seed failed:", e)
  process.exit(1)
})
