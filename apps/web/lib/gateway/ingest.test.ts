import { type TestDb, createTestDb } from "@/__tests__/helpers/db"
import { issueApiKey } from "@/lib/db/api-keys"
import { createModel } from "@/lib/db/models"
import { addPricingSnapshot } from "@/lib/db/pricing"
import { recentLogs } from "@/lib/db/request-logs"
import { createUser } from "@/lib/db/users"
// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { runIngest } from "./ingest"

describe("runIngest (async observability)", () => {
  let db: TestDb
  let teardown: () => Promise<void>
  let userId: string
  let rawKey: string

  beforeAll(async () => {
    ;({ db, teardown } = await createTestDb())
    const user = await createUser(db, { email: "ingest@example.com", passwordHash: "h" })
    userId = user.id
    rawKey = (await issueApiKey(db, { userId })).raw
    const model = await createModel(db, {
      slug: "gpt-5-5",
      name: "GPT-5.5",
      apiModelId: "gpt-5.5",
      lab: "OpenAI",
      family: "GPT",
      status: "active",
      contextWindow: 1_050_000,
    })
    await addPricingSnapshot(db, {
      modelId: model.id,
      inputPerMtok: "5",
      outputPerMtok: "30",
      effectiveDate: "2026-06-01",
      sourceUrl: "https://example.com/p",
    })
  }, 60_000)

  afterAll(async () => {
    await teardown()
  })

  function call(body: unknown, key = rawKey) {
    return runIngest(db, { authorization: key ? `Bearer ${key}` : null, body })
  }

  it("ingests a batch and computes cost from cited pricing", async () => {
    const res = await call({
      events: [
        { model: "openai/gpt-5.5", promptTokens: 1000, completionTokens: 500, latencyMs: 120 },
        { model: "gpt-5.5", promptTokens: 2000, completionTokens: 1000, status: 200 },
      ],
    })
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json.ingested).toBe(2)
    // (0.005+0.015) + (0.01+0.03) = 0.06
    expect(json.cost_usd).toBeCloseTo(0.06, 6)

    const logs = await recentLogs(db, userId, 5)
    expect(logs.some((l) => Number(l.costUsd) === 0.02)).toBe(true)
  })

  it("accepts a single event object too", async () => {
    const res = await call({ model: "openai/gpt-5.5", promptTokens: 1000, completionTokens: 0 })
    expect((await res.json()).ingested).toBe(1)
  })

  it("rejects missing/invalid keys and malformed bodies", async () => {
    expect((await call({ model: "x", promptTokens: 1, completionTokens: 1 }, "")).status).toBe(401)
    expect((await call({ nope: true })).status).toBe(400)
  })

  it("is lenient on unknown models — logs them with zero cost", async () => {
    const res = await call({ model: "mistral-large", provider: "mistral", promptTokens: 100, completionTokens: 50 })
    expect((await res.json()).ingested).toBe(1)
    const logs = await recentLogs(db, userId, 1)
    expect(logs[0]?.model).toBe("mistral-large")
    expect(Number(logs[0]?.costUsd)).toBe(0)
    expect(logs[0]?.provider).toBe("mistral")
  })

  it("enforces the monthly request quota at the batch level", async () => {
    const res = await runIngest(db, {
      authorization: `Bearer ${rawKey}`,
      body: { events: [{ model: "gpt-5.5", promptTokens: 1, completionTokens: 1 }] },
      overrides: { monthlyRequestLimit: 1 }, // already over from earlier ingests
    })
    expect(res.status).toBe(429)
    expect((await res.json()).error.code).toBe("plan_quota_exceeded")
  })
})
