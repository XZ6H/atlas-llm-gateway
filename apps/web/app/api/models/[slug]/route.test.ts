import { type TestDb, createTestDb } from "@/__tests__/helpers/db"
import { addBenchmarkScore } from "@/lib/db/benchmarks"
import { addFact } from "@/lib/db/facts"
import { createModel } from "@/lib/db/models"
import { insertNewsArticle } from "@/lib/db/news"
import { addPricingSnapshot } from "@/lib/db/pricing"
// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"
import { GET } from "./route"

vi.mock("@of-fandom/db", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@of-fandom/db")>()
  return {
    ...actual,
    getDb: () => testDb,
  }
})

let testDb: TestDb
let teardown: () => Promise<void>

function ctx(slug: string) {
  return { params: Promise.resolve({ slug }) }
}

describe("GET /api/models/[slug]", () => {
  beforeAll(async () => {
    ;({ db: testDb, teardown } = await createTestDb())
    const model = await createModel(testDb, {
      slug: "detail-model",
      name: "Detail Model",
      lab: "Anthropic",
      family: "Claude",
      status: "active",
      contextWindow: 200000,
    })
    await addPricingSnapshot(testDb, {
      modelId: model.id,
      inputPerMtok: "3.0000",
      outputPerMtok: "15.0000",
      effectiveDate: "2026-01-01",
      sourceUrl: "https://example.com/pricing",
    })
    await addBenchmarkScore(testDb, {
      modelId: model.id,
      benchmark: "SWE-bench Verified",
      score: "74.50",
      sourceUrl: "https://example.com/bench",
    })
    await addFact(testDb, {
      modelId: model.id,
      fact: "A fact.",
      sourceUrl: "https://example.com/fact",
    })
    await insertNewsArticle(testDb, {
      modelId: model.id,
      title: "Detail Model in the news",
      url: "https://example.com/news-1",
      source: "TechCrunch",
      sentiment: "positive",
      publishedAt: new Date("2026-02-01"),
    })
  }, 60_000)

  afterAll(async () => {
    await teardown()
  })

  it("returns the model with pricing, benchmarks, facts, and news attached", async () => {
    const res = await GET(
      new Request("http://localhost/api/models/detail-model"),
      ctx("detail-model"),
    )
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.data.slug).toBe("detail-model")
    expect(body.data.pricing).toHaveLength(1)
    expect(body.data.pricing[0].sourceUrl).toBe("https://example.com/pricing")
    expect(body.data.benchmarks).toHaveLength(1)
    expect(body.data.facts).toHaveLength(1)
    expect(body.data.recentNews).toHaveLength(1)
  })

  it("returns 404 for unknown slug", async () => {
    const res = await GET(new Request("http://localhost/api/models/nope"), ctx("nope"))
    expect(res.status).toBe(404)
  })
})
