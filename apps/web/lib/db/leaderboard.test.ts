import { type TestDb, createTestDb } from "@/__tests__/helpers/db"
// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { getLeaderboard } from "./leaderboard"
import { createModel, softDeleteModel } from "./models"
import { addPricingSnapshot } from "./pricing"

describe("leaderboard DB queries", () => {
  let db: TestDb
  let teardown: () => Promise<void>

  beforeAll(async () => {
    ;({ db, teardown } = await createTestDb())

    const cheap = await createModel(db, {
      slug: "lb-cheap",
      name: "Cheap Model",
      lab: "LabA",
      family: "A",
      status: "active",
      contextWindow: 128000,
    })
    const pricey = await createModel(db, {
      slug: "lb-pricey",
      name: "Pricey Model",
      lab: "LabB",
      family: "B",
      status: "active",
      contextWindow: 1000000,
    })
    // No pricing → must be excluded
    await createModel(db, {
      slug: "lb-unpriced",
      name: "Unpriced Model",
      lab: "LabC",
      family: "C",
      status: "active",
    })

    await addPricingSnapshot(db, {
      modelId: cheap.id,
      inputPerMtok: "0.2500",
      outputPerMtok: "1.2500",
      effectiveDate: "2026-01-01",
      sourceUrl: "https://example.com/pricing-a",
    })
    // Older + newer snapshot: leaderboard must use the newer one
    await addPricingSnapshot(db, {
      modelId: pricey.id,
      inputPerMtok: "20.0000",
      outputPerMtok: "100.0000",
      effectiveDate: "2025-06-01",
      sourceUrl: "https://example.com/pricing-b-old",
    })
    await addPricingSnapshot(db, {
      modelId: pricey.id,
      inputPerMtok: "15.0000",
      outputPerMtok: "75.0000",
      effectiveDate: "2026-02-01",
      sourceUrl: "https://example.com/pricing-b-new",
    })
  }, 60_000)

  afterAll(async () => {
    await teardown()
  })

  it("ranks by input price ascending by default, using the latest snapshot", async () => {
    const entries = await getLeaderboard(db)
    const slugs = entries.map((e) => e.slug)
    expect(slugs).toEqual(["lb-cheap", "lb-pricey"])
    expect(entries[0]?.rank).toBe(1)
    expect(entries[1]?.inputPerMtok).toBe(15) // newer snapshot, not 20
    expect(entries[1]?.pricingSourceUrl).toBe("https://example.com/pricing-b-new")
  })

  it("excludes models without pricing", async () => {
    const entries = await getLeaderboard(db)
    expect(entries.map((e) => e.slug)).not.toContain("lb-unpriced")
  })

  it("sorts by context window when requested", async () => {
    const entries = await getLeaderboard(db, { sort: "contextWindow" })
    expect(entries[0]?.slug).toBe("lb-pricey") // 1M ctx first
  })

  it("excludes soft-deleted models and respects limit", async () => {
    const limited = await getLeaderboard(db, { limit: 1 })
    expect(limited).toHaveLength(1)

    await softDeleteModel(db, "lb-cheap")
    const after = await getLeaderboard(db)
    expect(after.map((e) => e.slug)).not.toContain("lb-cheap")
  })
})
