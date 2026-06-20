// @vitest-environment node
import { describe, expect, it, vi } from "vitest"

vi.mock("@of-fandom/db", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@of-fandom/db")>()
  return { ...actual, getDb: () => ({}) }
})

import { POST } from "@/app/api/suggest/route"

function makeRequest(body: unknown) {
  return new Request("http://localhost/api/suggest", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
}

describe("POST /api/suggest", () => {
  it("accepts a new_model suggestion", async () => {
    const req = makeRequest({
      type: "new_model",
      modelName: "Qwen3-Max",
      referenceUrl: "https://qwenlm.github.io/blog/qwen3-max",
      notes: "Alibaba's flagship — missing from the index",
    })
    const res = await POST(req)
    expect(res.status).toBe(202)
    const body = await res.json()
    expect(body.message).toBeDefined()
  })

  it("accepts an inaccuracy report", async () => {
    const req = makeRequest({
      type: "inaccuracy",
      modelSlug: "claude-opus-4-8",
      field: "contextWindow",
      correction: "Context window is out of date",
      sourceUrl: "https://example.com/source",
    })
    const res = await POST(req)
    expect(res.status).toBe(202)
  })

  it("returns 400 when type is missing", async () => {
    const res = await POST(makeRequest({ modelName: "Missing type" }))
    expect(res.status).toBe(400)
  })

  it("returns 400 for new_model without modelName", async () => {
    const res = await POST(makeRequest({ type: "new_model", referenceUrl: "https://example.com" }))
    expect(res.status).toBe(400)
  })

  it("returns 400 for inaccuracy without modelSlug", async () => {
    const res = await POST(makeRequest({ type: "inaccuracy", field: "pricing", correction: "x" }))
    expect(res.status).toBe(400)
  })

  it("returns 400 for unknown type", async () => {
    const res = await POST(makeRequest({ type: "spam" }))
    expect(res.status).toBe(400)
  })

  it("returns 400 for invalid JSON body", async () => {
    const req = new Request("http://localhost/api/suggest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "not-json",
    })
    const res = await POST(req)
    expect(res.status).toBe(400)
  })
})
