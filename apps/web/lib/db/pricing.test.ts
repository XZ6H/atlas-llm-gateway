import { type TestDb, createTestDb } from "@/__tests__/helpers/db"
// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { createModel } from "./models"
import { addPricingSnapshot, getCurrentPricing, getPricingForModel } from "./pricing"

describe("pricing DB queries", () => {
  let db: TestDb
  let teardown: () => Promise<void>
  let modelId: string

  beforeAll(async () => {
    ;({ db, teardown } = await createTestDb())
    const model = await createModel(db, {
      slug: "priced-model",
      name: "Priced Model",
      lab: "Anthropic",
      family: "Claude",
      status: "active",
    })
    modelId = model.id
  }, 60_000)

  afterAll(async () => {
    await teardown()
  })

  it("inserts a snapshot with mandatory source url", async () => {
    const snap = await addPricingSnapshot(db, {
      modelId,
      inputPerMtok: "15.0000",
      outputPerMtok: "75.0000",
      cachedInputPerMtok: "1.5000",
      effectiveDate: "2025-06-01",
      sourceUrl: "https://docs.anthropic.com/en/docs/about-claude/pricing",
    })
    expect(snap.id).toBeDefined()
    expect(snap.inputPerMtok).toBe("15.0000")
    expect(snap.sourceUrl).toContain("anthropic.com")
  })

  it("getCurrentPricing returns the snapshot with latest effective date (history preserved)", async () => {
    await addPricingSnapshot(db, {
      modelId,
      inputPerMtok: "10.0000",
      outputPerMtok: "50.0000",
      effectiveDate: "2026-01-15",
      sourceUrl: "https://docs.anthropic.com/en/docs/about-claude/pricing",
    })

    const current = await getCurrentPricing(db, modelId)
    expect(current?.inputPerMtok).toBe("10.0000")
    expect(current?.effectiveDate).toBe("2026-01-15")

    const history = await getPricingForModel(db, modelId)
    expect(history).toHaveLength(2)
    expect(history[0]?.effectiveDate).toBe("2026-01-15") // newest first
    expect(history[1]?.effectiveDate).toBe("2025-06-01")
  })

  it("returns null current pricing for a model with no snapshots", async () => {
    const bare = await createModel(db, {
      slug: "unpriced",
      name: "Unpriced",
      lab: "L",
      family: "F",
      status: "active",
    })
    expect(await getCurrentPricing(db, bare.id)).toBeNull()
    expect(await getPricingForModel(db, bare.id)).toHaveLength(0)
  })
})
