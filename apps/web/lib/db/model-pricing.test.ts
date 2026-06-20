import { type TestDb, createTestDb } from "@/__tests__/helpers/db"
import { createModel } from "@/lib/db/models"
import { addPricingSnapshot } from "@/lib/db/pricing"
// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { getPricingForApiModel, listPricingCandidates } from "./model-pricing"

describe("model-pricing bridge", () => {
  let db: TestDb
  let teardown: () => Promise<void>

  beforeAll(async () => {
    ;({ db, teardown } = await createTestDb())
    const opus = await createModel(db, {
      slug: "claude-opus-4-8",
      name: "Claude Opus 4.8",
      apiModelId: "claude-opus-4-8",
      lab: "Anthropic",
      family: "Claude",
      status: "active",
      contextWindow: 1_000_000,
    })
    await addPricingSnapshot(db, {
      modelId: opus.id,
      inputPerMtok: "5",
      outputPerMtok: "25",
      cachedInputPerMtok: "0.5",
      effectiveDate: "2026-06-01",
      sourceUrl: "https://example.com/p",
    })
    // a model with no pricing -> excluded from candidates / null pricing
    await createModel(db, {
      slug: "no-price",
      name: "No Price",
      apiModelId: "no-price-v1",
      lab: "X",
      family: "X",
      status: "active",
    })
  }, 60_000)

  afterAll(async () => {
    await teardown()
  })

  it("resolves a provider model id (api_model_id) to current pricing", async () => {
    const r = await getPricingForApiModel(db, "claude-opus-4-8")
    expect(r?.slug).toBe("claude-opus-4-8")
    expect(r?.pricing).toEqual({ inputPerMtok: 5, outputPerMtok: 25, cachedInputPerMtok: 0.5 })
    expect(r?.contextWindow).toBe(1_000_000)
  })

  it("matches case-insensitively and by slug", async () => {
    expect(await getPricingForApiModel(db, "CLAUDE-OPUS-4-8")).not.toBeNull()
  })

  it("returns null for unknown models and models without pricing", async () => {
    expect(await getPricingForApiModel(db, "mistral-large")).toBeNull()
    expect(await getPricingForApiModel(db, "no-price-v1")).toBeNull()
  })

  it("lists only active models that have pricing as candidates", async () => {
    const candidates = await listPricingCandidates(db)
    expect(candidates.map((c) => c.slug)).toEqual(["claude-opus-4-8"])
    expect(candidates[0]?.pricing.inputPerMtok).toBe(5)
  })
})
