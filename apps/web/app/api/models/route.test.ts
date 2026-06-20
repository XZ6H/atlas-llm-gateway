import { type TestDb, createTestDb } from "@/__tests__/helpers/db"
import { createModel } from "@/lib/db/models"
// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"
import { GET } from "./route"

// vi.mock is hoisted above imports — when route.ts loads it calls getDb() inside handlers,
// so testDb only needs to be set before the first request, not before module load.
vi.mock("@of-fandom/db", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@of-fandom/db")>()
  return {
    ...actual,
    getDb: () => testDb,
  }
})

let testDb: TestDb
let teardown: () => Promise<void>

describe("GET /api/models", () => {
  beforeAll(async () => {
    ;({ db: testDb, teardown } = await createTestDb())
    await createModel(testDb, {
      slug: "route-model-a",
      name: "Route Model A",
      lab: "Anthropic",
      family: "Claude",
      status: "active",
    })
    await createModel(testDb, {
      slug: "route-model-b",
      name: "Route Model B",
      lab: "OpenAI",
      family: "GPT",
      status: "retired",
    })
    await createModel(testDb, {
      slug: "route-model-c",
      name: "Route Model C",
      lab: "Anthropic",
      family: "Claude",
      status: "active",
    })
  }, 60_000)

  afterAll(async () => {
    await teardown()
  })

  it("returns 200 with data + meta", async () => {
    const res = await GET(new Request("http://localhost/api/models"))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(Array.isArray(body.data)).toBe(true)
    expect(body.meta).toHaveProperty("nextCursor")
    expect(body.meta).toHaveProperty("total")
  })

  it("respects limit query param", async () => {
    const res = await GET(new Request("http://localhost/api/models?limit=1"))
    const body = await res.json()
    expect(body.data.length).toBeLessThanOrEqual(1)
  })

  it("filters by status and lab", async () => {
    const retired = await (
      await GET(new Request("http://localhost/api/models?status=retired&limit=100"))
    ).json()
    expect(retired.data.every((m: { status: string }) => m.status === "retired")).toBe(true)

    const anthropic = await (
      await GET(new Request("http://localhost/api/models?lab=Anthropic&limit=100"))
    ).json()
    expect(anthropic.data.every((m: { lab: string }) => m.lab === "Anthropic")).toBe(true)
  })

  it("cursor-based pagination works without overlap", async () => {
    const first = await (await GET(new Request("http://localhost/api/models?limit=1"))).json()
    const cursor = first.meta.nextCursor
    expect(cursor).not.toBeNull()

    const second = await (
      await GET(new Request(`http://localhost/api/models?limit=1&cursor=${cursor}`))
    ).json()
    const firstIds = first.data.map((m: { id: string }) => m.id)
    expect(second.data.some((m: { id: string }) => firstIds.includes(m.id))).toBe(false)
  })

  it("returns 400 for invalid limit or status", async () => {
    expect((await GET(new Request("http://localhost/api/models?limit=0"))).status).toBe(400)
    expect((await GET(new Request("http://localhost/api/models?status=beta"))).status).toBe(400)
  })
})
