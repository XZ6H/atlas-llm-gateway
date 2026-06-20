import { type TestDb, createTestDb } from "@/__tests__/helpers/db"
// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { addFact, getFactsForModel } from "./facts"
import { createModel } from "./models"

describe("facts DB queries", () => {
  let db: TestDb
  let teardown: () => Promise<void>
  let modelId: string

  beforeAll(async () => {
    ;({ db, teardown } = await createTestDb())
    const model = await createModel(db, {
      slug: "facted-model",
      name: "Facted Model",
      lab: "Anthropic",
      family: "Claude",
      status: "active",
    })
    modelId = model.id

    await addFact(db, {
      modelId,
      fact: "Added vision support.",
      category: "changelog",
      sourceUrl: "https://example.com/changelog",
      verified: true,
    })
    await addFact(db, {
      modelId,
      fact: "Named after a literary form.",
      category: "trivia",
      sourceUrl: "https://example.com/naming",
      verified: false,
    })
  }, 60_000)

  afterAll(async () => {
    await teardown()
  })

  it("defaults category to trivia and verified to false", async () => {
    const fact = await addFact(db, {
      modelId,
      fact: "Default fields fact.",
      sourceUrl: "https://example.com/defaults",
    })
    expect(fact.category).toBe("trivia")
    expect(fact.verified).toBe(false)
  })

  it("filters by verifiedOnly", async () => {
    const verified = await getFactsForModel(db, modelId, { verifiedOnly: true })
    expect(verified.length).toBeGreaterThanOrEqual(1)
    expect(verified.every((f) => f.verified)).toBe(true)
  })

  it("filters by category", async () => {
    const changelog = await getFactsForModel(db, modelId, { category: "changelog" })
    expect(changelog.every((f) => f.category === "changelog")).toBe(true)
    expect(changelog.map((f) => f.fact)).toContain("Added vision support.")
  })
})
