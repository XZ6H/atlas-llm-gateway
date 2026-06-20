import { type TestDb, createTestDb } from "@/__tests__/helpers/db"
import { createModel } from "@/lib/db/models"
import { insertNewsArticle } from "@/lib/db/news"
// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"
import { GET } from "./route"

vi.mock("@of-fandom/db", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@of-fandom/db")>()
  return { ...actual, getDb: () => testDb }
})

let testDb: TestDb
let teardown: () => Promise<void>

describe("GET /api/news", () => {
  beforeAll(async () => {
    ;({ db: testDb, teardown } = await createTestDb())

    const model = await createModel(testDb, {
      slug: "news-route-model",
      name: "News Route Model",
      lab: "Anthropic",
      family: "Claude",
      status: "active",
    })

    await insertNewsArticle(testDb, {
      modelId: model.id,
      title: "Model sets benchmark record",
      url: "https://example.com/news-1",
      source: "TechCrunch",
      sentiment: "positive",
      publishedAt: new Date("2026-01-01"),
    })
    await insertNewsArticle(testDb, {
      modelId: model.id,
      title: "Model pricing criticised",
      url: "https://example.com/news-2",
      source: "The Register",
      sentiment: "negative",
      publishedAt: new Date("2026-02-01"),
    })
    await insertNewsArticle(testDb, {
      modelId: null,
      title: "AI industry update",
      url: "https://example.com/news-3",
      source: "The Verge",
      sentiment: "neutral",
      publishedAt: new Date("2026-03-01"),
    })
  }, 60_000)

  afterAll(async () => {
    await teardown()
  })

  it("returns 200 with data and meta", async () => {
    const res = await GET(new Request("http://localhost/api/news"))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(Array.isArray(body.data)).toBe(true)
    expect(body.meta).toHaveProperty("nextCursor")
    expect(body.meta).toHaveProperty("total")
  })

  it("filters by sentiment", async () => {
    const res = await GET(new Request("http://localhost/api/news?sentiment=positive"))
    const body = await res.json()
    expect(body.data.every((a: { sentiment: string }) => a.sentiment === "positive")).toBe(true)
  })

  it("respects limit", async () => {
    const res = await GET(new Request("http://localhost/api/news?limit=1"))
    const body = await res.json()
    expect(body.data.length).toBeLessThanOrEqual(1)
  })

  it("returns 400 for invalid sentiment or limit", async () => {
    expect((await GET(new Request("http://localhost/api/news?sentiment=unknown"))).status).toBe(400)
    expect((await GET(new Request("http://localhost/api/news?limit=0"))).status).toBe(400)
  })
})
