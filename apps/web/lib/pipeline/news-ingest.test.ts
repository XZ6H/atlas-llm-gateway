import { type TestDb, createTestDb } from "@/__tests__/helpers/db"
import { server } from "@/__tests__/helpers/handlers"
import { createModel, getModelBySlug } from "@/lib/db/models"
import { getNewsArticleByUrl } from "@/lib/db/news"
// @vitest-environment node
import { http, HttpResponse } from "msw"
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest"
import { runNewsIngest } from "./news-ingest"

const NEWSAPI = "https://newsapi.org/v2/everything"
const ANTHROPIC = "https://api.anthropic.com/v1/messages"

function claude(text: string) {
  return HttpResponse.json({
    content: [{ type: "text", text }],
  })
}

// NewsAPI returns articles keyed by the per-family/lab query (?q=).
const ARTICLES: Record<string, unknown[]> = {
  '"Claude" Anthropic': [
    {
      title: "Claude Atlas 1 sets a new benchmark record",
      url: "https://news.ex/atlas",
      description: "Anthropic's Claude Atlas 1 tops the leaderboard.",
      publishedAt: "2026-02-01T00:00:00Z",
      source: { name: "TechCrunch" },
    },
  ],
  '"GPT" OpenAI': [
    {
      title: "AI industry roundup for the week",
      url: "https://news.ex/roundup",
      description: "A general piece mentioning many models.",
      publishedAt: "2026-02-02T00:00:00Z",
      source: { name: "TechCrunch" },
    },
  ],
  '"Gemini" Google DeepMind': [
    {
      title: "Gemini Storm rumored to launch soon",
      url: "https://news.ex/gemini",
      description: "Unconfirmed report about a new Gemini model.",
      publishedAt: "2026-02-03T00:00:00Z",
      source: { name: "TechCrunch" },
    },
  ],
}

// Claude tags by article title found in the user message.
function tagFor(userMsg: string): string {
  if (userMsg.includes("Claude Atlas 1 sets"))
    return '{"model_slugs":["ingest-atlas"],"sentiment":"positive","confidence":0.95}'
  if (userMsg.includes("Gemini Storm rumored"))
    // non-empty but below threshold
    return '{"model_slugs":["ingest-gemini"],"sentiment":"neutral","confidence":0.6}'
  // roundup: no clear subject
  return '{"model_slugs":[],"sentiment":"neutral","confidence":0.5}'
}

const handlers = [
  http.get(NEWSAPI, ({ request }) => {
    const q = new URL(request.url).searchParams.get("q") ?? ""
    return HttpResponse.json({ status: "ok", totalResults: 0, articles: ARTICLES[q] ?? [] })
  }),
  http.post(ANTHROPIC, async ({ request }) => {
    const body = (await request.json()) as { messages: { content: string }[] }
    return claude(tagFor(body.messages[0]?.content ?? ""))
  }),
]

let testDb: TestDb
let teardown: () => Promise<void>

describe("runNewsIngest", () => {
  beforeAll(async () => {
    ;({ db: testDb, teardown } = await createTestDb())

    await createModel(testDb, {
      slug: "ingest-atlas",
      name: "Claude Atlas 1",
      lab: "Anthropic",
      family: "Claude",
      status: "active",
    })
    await createModel(testDb, {
      slug: "ingest-gpt",
      name: "GPT Maker",
      lab: "OpenAI",
      family: "GPT",
      status: "active",
    })
    await createModel(testDb, {
      slug: "ingest-gemini",
      name: "Gemini Storm",
      lab: "Google DeepMind",
      family: "Gemini",
      status: "active",
    })

    // Start MSW only after the container is up so testcontainers' Docker calls
    // are never intercepted. DB traffic is TCP (pg), not HTTP, so MSW ignores it.
    server.listen({ onUnhandledRequest: "bypass" })
    server.use(...handlers)
  }, 90_000)

  afterEach(() => {
    // Re-register the suite-wide handlers (resetHandlers drops server.use additions).
    server.resetHandlers(...handlers)
  })

  afterAll(async () => {
    server.close()
    await teardown()
  })

  it("fetches per family/lab, tags, thresholds, and inserts matched articles", async () => {
    const result = await runNewsIngest(testDb, {
      newsApiKey: "news-key",
      anthropicKey: "claude-key",
    })

    expect(result.processed).toBe(3) // atlas + roundup + gemini
    expect(result.tagged).toBe(1) // only atlas clears match + 0.7 threshold
    expect(result.inserted).toBe(1)

    const atlas = await getNewsArticleByUrl(testDb, "https://news.ex/atlas")
    expect(atlas).not.toBeNull()
    expect(atlas?.sentiment).toBe("positive")
    expect(atlas?.source).toBe("TechCrunch")

    // below-threshold (gemini, 0.6) and no-match (roundup) are not inserted
    expect(await getNewsArticleByUrl(testDb, "https://news.ex/gemini")).toBeNull()
    expect(await getNewsArticleByUrl(testDb, "https://news.ex/roundup")).toBeNull()
  })

  it("attributes the article to the primary tagged model", async () => {
    const atlas = await getNewsArticleByUrl(testDb, "https://news.ex/atlas")
    const atlasModel = await getModelBySlug(testDb, "ingest-atlas")
    expect(atlas?.modelId).toBe(atlasModel?.id)
  })

  it("is idempotent — re-running inserts nothing new (dedup by url)", async () => {
    const result = await runNewsIngest(testDb, {
      newsApiKey: "news-key",
      anthropicKey: "claude-key",
    })
    expect(result.tagged).toBe(1)
    expect(result.inserted).toBe(0) // atlas already present
  })

  it("skips without throwing when API keys are missing", async () => {
    const result = await runNewsIngest(testDb, { newsApiKey: "", anthropicKey: "" })
    expect(result.skipped).toBe(true)
    expect(result.inserted).toBe(0)
  })
})
