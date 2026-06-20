import { type TestDb, createTestDb } from "@/__tests__/helpers/db"
import { createModel } from "@/lib/db/models"
import { addPricingSnapshot } from "@/lib/db/pricing"
// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"

vi.mock("@of-fandom/db", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@of-fandom/db")>()
  return { ...actual, getDb: () => testDb }
})

let testDb: TestDb
let teardown: () => Promise<void>

import { GET } from "@/app/api/leaderboard/route"

describe("GET /api/leaderboard", () => {
  beforeAll(async () => {
    ;({ db: testDb, teardown } = await createTestDb())

    const [cheap, mid, pricey] = await Promise.all([
      createModel(testDb, {
        slug: "lb-cheap",
        name: "Cheap",
        lab: "A",
        family: "a",
        status: "active",
        contextWindow: 128000,
      }),
      createModel(testDb, {
        slug: "lb-mid",
        name: "Mid",
        lab: "B",
        family: "b",
        status: "active",
        contextWindow: 1000000,
      }),
      createModel(testDb, {
        slug: "lb-pricey",
        name: "Pricey",
        lab: "C",
        family: "c",
        status: "active",
        contextWindow: 200000,
      }),
    ])

    // Pricey has 2 snapshots — the latest must win
    await addPricingSnapshot(testDb, {
      modelId: pricey.id,
      inputPerMtok: "30.0000",
      outputPerMtok: "120.0000",
      effectiveDate: "2025-01-01",
      sourceUrl: "https://example.com/old",
    })
    await addPricingSnapshot(testDb, {
      modelId: pricey.id,
      inputPerMtok: "15.0000",
      outputPerMtok: "75.0000",
      effectiveDate: "2026-01-01",
      sourceUrl: "https://example.com/new",
    })
    await addPricingSnapshot(testDb, {
      modelId: mid.id,
      inputPerMtok: "3.0000",
      outputPerMtok: "15.0000",
      effectiveDate: "2026-01-01",
      sourceUrl: "https://example.com/mid",
    })
    await addPricingSnapshot(testDb, {
      modelId: cheap.id,
      inputPerMtok: "0.2500",
      outputPerMtok: "1.2500",
      effectiveDate: "2026-01-01",
      sourceUrl: "https://example.com/cheap",
    })
  }, 60_000)

  afterAll(() => teardown())

  it("ranks models by input price ascending using the latest snapshot", async () => {
    const res = await GET(new Request("http://localhost/api/leaderboard"))
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.data).toHaveLength(3)
    expect(body.data.map((m: { slug: string }) => m.slug)).toEqual([
      "lb-cheap",
      "lb-mid",
      "lb-pricey",
    ])
    expect(body.data[0].rank).toBe(1)
    expect(body.data[2].inputPerMtok).toBe(15) // latest snapshot, not 30
  })

  it("sorts by context window when requested", async () => {
    const res = await GET(new Request("http://localhost/api/leaderboard?sort=contextWindow"))
    const body = await res.json()
    expect(body.data[0].slug).toBe("lb-mid") // 1M ctx
  })

  it("respects the limit param and rejects bad sort values", async () => {
    const limited = await GET(new Request("http://localhost/api/leaderboard?limit=2"))
    expect((await limited.json()).data).toHaveLength(2)

    const bad = await GET(new Request("http://localhost/api/leaderboard?sort=vibes"))
    expect(bad.status).toBe(400)
  })
})
