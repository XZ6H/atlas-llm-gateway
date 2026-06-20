import { type TestDb, createTestDb } from "@/__tests__/helpers/db"
import { server } from "@/__tests__/helpers/handlers"
import { issueApiKey } from "@/lib/db/api-keys"
import { addCredential } from "@/lib/db/credentials"
import { createModel } from "@/lib/db/models"
import { addPricingSnapshot } from "@/lib/db/pricing"
import { insertRequestLog, recentLogs } from "@/lib/db/request-logs"
import { createUser } from "@/lib/db/users"
// @vitest-environment node
import { http, HttpResponse } from "msw"
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest"
import { runGatewayRequest } from "./runtime"

const OPENAI = "https://api.openai.com/v1/chat/completions"

function completion(usage: { prompt: number; completion: number; cached?: number }) {
  return HttpResponse.json({
    id: "chatcmpl-1",
    object: "chat.completion",
    model: "gpt-5.5",
    choices: [{ index: 0, message: { role: "assistant", content: "hi" }, finish_reason: "stop" }],
    usage: {
      prompt_tokens: usage.prompt,
      completion_tokens: usage.completion,
      ...(usage.cached ? { prompt_tokens_details: { cached_tokens: usage.cached } } : {}),
    },
  })
}

function sseStream(chunks: string[]) {
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      const enc = new TextEncoder()
      for (const c of chunks) controller.enqueue(enc.encode(c))
      controller.close()
    },
  })
  return new HttpResponse(body, {
    headers: { "content-type": "text/event-stream" },
  })
}

const handlers = [http.post(OPENAI, () => completion({ prompt: 1000, completion: 500 }))]

let db: TestDb
let teardown: () => Promise<void>
let userId: string
let rawKey: string
let budgetKeyRaw: string
let budgetKeyId: string
const originalEnc = process.env.ENCRYPTION_KEY

describe("runGatewayRequest", () => {
  beforeAll(async () => {
    process.env.ENCRYPTION_KEY = Buffer.alloc(32, 11).toString("base64")
    ;({ db, teardown } = await createTestDb())

    const user = await createUser(db, { email: "gw@example.com", passwordHash: "h" })
    userId = user.id
    await addCredential(db, { userId, provider: "openai", apiKey: "sk-real-openai-key-1234" })
    rawKey = (await issueApiKey(db, { userId, label: "default" })).raw
    const budgetKey = await issueApiKey(db, { userId, label: "capped", budgetUsdMonthly: 0.01 })
    budgetKeyRaw = budgetKey.raw
    budgetKeyId = budgetKey.row.id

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

    server.listen({ onUnhandledRequest: "bypass" })
    server.use(...handlers)
  }, 90_000)

  afterEach(() => server.resetHandlers(...handlers))
  afterAll(async () => {
    process.env.ENCRYPTION_KEY = originalEnc
    server.close()
    await teardown()
  })

  function call(body: unknown, key = rawKey) {
    return runGatewayRequest(db, { authorization: `Bearer ${key}`, body })
  }

  it("proxies a chat completion, forwards the body, and meters cost from cited pricing", async () => {
    const res = await call({ model: "openai/gpt-5.5", messages: [{ role: "user", content: "hi" }] })
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json.choices[0].message.content).toBe("hi")
    // 1000/1e6*5 + 500/1e6*30 = 0.005 + 0.015 = 0.02
    expect(res.headers.get("x-atlas-cost-usd")).toBe("0.020000")
    expect(res.headers.get("x-atlas-provider")).toBe("openai")

    const logs = await recentLogs(db, userId, 1)
    expect(logs[0]?.model).toBe("gpt-5.5")
    expect(Number(logs[0]?.costUsd)).toBeCloseTo(0.02, 6)
    expect(logs[0]?.promptTokens).toBe(1000)
  })

  it("rejects missing and invalid Atlas keys with 401", async () => {
    const noKey = await runGatewayRequest(db, {
      authorization: null,
      body: { model: "openai/gpt-5.5" },
    })
    expect(noKey.status).toBe(401)
    const bad = await call({ model: "openai/gpt-5.5" }, "atlas_sk_bogus")
    expect(bad.status).toBe(401)
  })

  it("400s an unroutable model and a body without model", async () => {
    expect((await call({ model: "mistral-large" })).status).toBe(400)
    expect((await call({ messages: [] })).status).toBe(400)
  })

  it("400s when the user has no provider key for the routed provider", async () => {
    const res = await call({ model: "anthropic/claude-opus-4-8", messages: [] })
    expect(res.status).toBe(400)
    const json = await res.json()
    expect(json.error.code).toBe("provider_key_missing")
  })

  it("402s when a key's monthly budget is exhausted", async () => {
    // spend over the $0.01 cap on the budget key first
    await insertRequestLog(db, {
      userId,
      apiKeyId: budgetKeyId,
      provider: "openai",
      model: "gpt-5.5",
      costUsd: 0.05,
      latencyMs: 10,
      status: 200,
    })
    const res = await call({ model: "openai/gpt-5.5", messages: [] }, budgetKeyRaw)
    expect(res.status).toBe(402)
    expect((await res.json()).error.code).toBe("budget_exceeded")
  })

  it("429s when the monthly request quota is exceeded", async () => {
    const res = await runGatewayRequest(db, {
      authorization: `Bearer ${rawKey}`,
      body: { model: "openai/gpt-5.5", messages: [] },
      overrides: { monthlyRequestLimit: 1 }, // already ≥1 log from the success test
    })
    expect(res.status).toBe(429)
    expect((await res.json()).error.code).toBe("plan_quota_exceeded")
  })

  it("streams SSE through and meters the usage chunk on completion", async () => {
    server.use(
      http.post(OPENAI, () =>
        sseStream([
          'data: {"choices":[{"delta":{"content":"he"}}]}\n\n',
          'data: {"choices":[{"delta":{"content":"llo"}}]}\n\n',
          'data: {"choices":[],"usage":{"prompt_tokens":2000,"completion_tokens":1000}}\n\n',
          "data: [DONE]\n\n",
        ]),
      ),
    )
    const before = (await recentLogs(db, userId, 1))[0]
    const res = await call({ model: "openai/gpt-5.5", stream: true, messages: [] })
    expect(res.status).toBe(200)
    expect(res.headers.get("content-type")).toContain("text/event-stream")

    // drain the stream — triggers metering on completion
    const text = await res.text()
    expect(text).toContain("hello".slice(0, 2)) // "he"
    expect(text).toContain("[DONE]")

    const after = (await recentLogs(db, userId, 1))[0]
    expect(after?.id).not.toBe(before?.id)
    expect(after?.streamed).toBe(1)
    // 2000/1e6*5 + 1000/1e6*30 = 0.01 + 0.03 = 0.04
    expect(Number(after?.costUsd)).toBeCloseTo(0.04, 6)
  })
})
