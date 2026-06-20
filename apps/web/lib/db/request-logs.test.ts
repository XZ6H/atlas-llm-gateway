import { type TestDb, createTestDb } from "@/__tests__/helpers/db"
import { issueApiKey } from "@/lib/db/api-keys"
import { createUser } from "@/lib/db/users"
// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import {
  insertRequestLog,
  monthlyRequestCount,
  monthlySpendForApiKey,
  monthlySummary,
  recentLogs,
  spendByModel,
} from "./request-logs"

describe("request-logs aggregations", () => {
  let db: TestDb
  let teardown: () => Promise<void>
  let userId: string
  let keyId: string

  beforeAll(async () => {
    process.env.ENCRYPTION_KEY = Buffer.alloc(32, 5).toString("base64")
    ;({ db, teardown } = await createTestDb())
    const user = await createUser(db, { email: "logs@example.com", passwordHash: "h" })
    userId = user.id
    keyId = (await issueApiKey(db, { userId })).row.id

    await insertRequestLog(db, {
      userId,
      apiKeyId: keyId,
      provider: "openai",
      model: "gpt-5.5",
      promptTokens: 1000,
      completionTokens: 500,
      costUsd: 0.02,
      latencyMs: 100,
      status: 200,
    })
    await insertRequestLog(db, {
      userId,
      apiKeyId: keyId,
      provider: "anthropic",
      model: "claude-opus-4-8",
      promptTokens: 2000,
      completionTokens: 1000,
      costUsd: 0.035,
      latencyMs: 200,
      status: 200,
    })
    await insertRequestLog(db, {
      userId,
      apiKeyId: keyId,
      provider: "openai",
      model: "gpt-5.5",
      promptTokens: 500,
      completionTokens: 200,
      costUsd: 0.01,
      latencyMs: 80,
      status: 200,
    })
  }, 60_000)

  afterAll(async () => {
    await teardown()
  })

  it("summarizes the month: cost, requests, tokens", async () => {
    const s = await monthlySummary(db, userId)
    expect(s.totalRequests).toBe(3)
    expect(s.totalCostUsd).toBeCloseTo(0.065, 6)
    expect(s.totalTokens).toBe(1000 + 500 + 2000 + 1000 + 500 + 200)
  })

  it("counts monthly requests and per-key spend", async () => {
    expect(await monthlyRequestCount(db, userId)).toBe(3)
    expect(await monthlySpendForApiKey(db, keyId)).toBeCloseTo(0.065, 6)
  })

  it("groups spend by model, highest first", async () => {
    const rows = await spendByModel(db, userId)
    // claude 0.035 > gpt-5.5 0.03 (0.02 + 0.01)
    expect(rows[0]?.model).toBe("claude-opus-4-8")
    expect(rows[0]?.costUsd).toBeCloseTo(0.035, 6)
    const gpt = rows.find((r) => r.model === "gpt-5.5")
    expect(gpt?.requests).toBe(2)
    expect(gpt?.costUsd).toBeCloseTo(0.03, 6)
  })

  it("returns recent logs newest first", async () => {
    const logs = await recentLogs(db, userId, 10)
    expect(logs).toHaveLength(3)
  })
})
