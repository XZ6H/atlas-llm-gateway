import { type TestDb, createTestDb } from "@/__tests__/helpers/db"
import { createModel } from "@/lib/db/models"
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

describe("GET /api/og", () => {
  beforeAll(async () => {
    ;({ db: testDb, teardown } = await createTestDb())
    const model = await createModel(testDb, {
      slug: "og-model",
      name: "OG Model",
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
  }, 60_000)

  afterAll(async () => {
    await teardown()
  })

  it("returns a PNG for the default site-level image when no slug given", async () => {
    const res = await GET(new Request("http://localhost/api/og"))
    expect(res.status).toBe(200)
    expect(res.headers.get("content-type")).toContain("image/png")
  })

  it("returns a PNG for a known model slug", async () => {
    const res = await GET(new Request("http://localhost/api/og?slug=og-model"))
    expect(res.status).toBe(200)
    expect(res.headers.get("content-type")).toContain("image/png")
  })

  it("returns 404 for an unknown model slug", async () => {
    const res = await GET(new Request("http://localhost/api/og?slug=does-not-exist"))
    expect(res.status).toBe(404)
  })
})
