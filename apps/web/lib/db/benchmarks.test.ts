import { type TestDb, createTestDb } from "@/__tests__/helpers/db"
// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { addBenchmarkScore, getBenchmarksForModel } from "./benchmarks"
import { createModel } from "./models"

describe("benchmarks DB queries", () => {
  let db: TestDb
  let teardown: () => Promise<void>
  let modelId: string

  beforeAll(async () => {
    ;({ db, teardown } = await createTestDb())
    const model = await createModel(db, {
      slug: "benched-model",
      name: "Benched Model",
      lab: "Anthropic",
      family: "Claude",
      status: "active",
    })
    modelId = model.id
  }, 60_000)

  afterAll(async () => {
    await teardown()
  })

  it("inserts a score with provenance flags", async () => {
    const score = await addBenchmarkScore(db, {
      modelId,
      benchmark: "SWE-bench Verified",
      score: "74.50",
      selfReported: true,
      sourceUrl: "https://www.anthropic.com/news/example",
    })
    expect(score.benchmark).toBe("SWE-bench Verified")
    expect(score.selfReported).toBe(true)
    expect(score.maxScore).toBe("100.00") // default
  })

  it("lists scores for a model ordered by score desc", async () => {
    await addBenchmarkScore(db, {
      modelId,
      benchmark: "GPQA Diamond",
      score: "81.20",
      selfReported: false,
      sourceUrl: "https://example.com/independent-eval",
    })
    const scores = await getBenchmarksForModel(db, modelId)
    expect(scores).toHaveLength(2)
    expect(Number(scores[0]?.score)).toBeGreaterThanOrEqual(Number(scores[1]?.score))
  })

  it("returns empty list for a model with no scores", async () => {
    const bare = await createModel(db, {
      slug: "unbenched",
      name: "Unbenched",
      lab: "L",
      family: "F",
      status: "active",
    })
    expect(await getBenchmarksForModel(db, bare.id)).toHaveLength(0)
  })
})
