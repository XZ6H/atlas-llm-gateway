import { type TestDb, createTestDb } from "@/__tests__/helpers/db"
import { createModel } from "@/lib/db/models"
import { insertNewsArticle } from "@/lib/db/news"
// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"

vi.mock("@of-fandom/db", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@of-fandom/db")>()
  return { ...actual, getDb: () => testDb }
})

let testDb: TestDb
let teardown: () => Promise<void>

import { GET } from "@/app/api/search/route"

describe("GET /api/search", () => {
  beforeAll(async () => {
    ;({ db: testDb, teardown } = await createTestDb())

    await createModel(testDb, {
      slug: "search-sonnet",
      name: "Claude Sonnet 4.6",
      lab: "Anthropic",
      family: "Claude",
      status: "active",
      apiModelId: "claude-sonnet-4-6",
    })
    await createModel(testDb, {
      slug: "search-gpt",
      name: "GPT-5",
      lab: "OpenAI",
      family: "GPT",
      status: "active",
    })
    const tagged = await createModel(testDb, {
      slug: "search-gemini",
      name: "Gemini 3 Pro",
      lab: "Google DeepMind",
      family: "Gemini",
      status: "active",
    })

    await insertNewsArticle(testDb, {
      modelId: tagged.id,
      title: "Gemini 3 Pro tops new benchmark",
      url: "https://example.com/gemini-bench",
      source: "MediaNews",
      sentiment: "positive",
      publishedAt: new Date("2026-01-01"),
    })
  }, 60_000)

  afterAll(() => teardown())

  it("returns 400 when q is missing or empty", async () => {
    expect((await GET(new Request("http://localhost/api/search"))).status).toBe(400)
    expect((await GET(new Request("http://localhost/api/search?q="))).status).toBe(400)
  })

  it("matches models by name (case-insensitive)", async () => {
    const body = await (await GET(new Request("http://localhost/api/search?q=sonnet"))).json()
    const slugs = body.data.models.map((m: { slug: string }) => m.slug)
    expect(slugs).toContain("search-sonnet")
    expect(slugs).not.toContain("search-gpt")
  })

  it("matches models by api model id", async () => {
    const body = await (
      await GET(new Request("http://localhost/api/search?q=claude-sonnet-4-6"))
    ).json()
    expect(body.data.models.map((m: { slug: string }) => m.slug)).toContain("search-sonnet")
  })

  it("matches models by lab name", async () => {
    const body = await (await GET(new Request("http://localhost/api/search?q=OpenAI"))).json()
    expect(body.data.models.map((m: { slug: string }) => m.slug)).toContain("search-gpt")
  })

  it("returns news articles matching the query", async () => {
    const body = await (
      await GET(new Request("http://localhost/api/search?q=gemini+benchmark"))
    ).json()
    expect(body.data.news.length).toBeGreaterThan(0)
    expect(body.data.news[0].title).toContain("Gemini")
  })

  it("is typo-tolerant (trigram): 'claud sonet' finds Claude Sonnet", async () => {
    const body = await (await GET(new Request("http://localhost/api/search?q=claud+sonet"))).json()
    expect(body.data.models.map((m: { slug: string }) => m.slug)).toContain("search-sonnet")
  })

  it("returns empty results for no match, echoes query, totals correctly", async () => {
    const empty = await (await GET(new Request("http://localhost/api/search?q=zzznomatch"))).json()
    expect(empty.data.models).toHaveLength(0)
    expect(empty.data.news).toHaveLength(0)

    const body = await (await GET(new Request("http://localhost/api/search?q=gemini"))).json()
    expect(body.data.query).toBe("gemini")
    expect(body.data.total).toBe(body.data.models.length + body.data.news.length)
  })
})
