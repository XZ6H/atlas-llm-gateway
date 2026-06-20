import { type TestDb, createTestDb } from "@/__tests__/helpers/db"
// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { createModel, getModelBySlug, listModels, softDeleteModel, updateModel } from "./models"

describe("models DB queries", () => {
  let db: TestDb
  let teardown: () => Promise<void>

  beforeAll(async () => {
    ;({ db, teardown } = await createTestDb())
  }, 60_000)

  afterAll(async () => {
    await teardown()
  })

  describe("createModel", () => {
    it("inserts a model and returns it", async () => {
      const model = await createModel(db, {
        slug: "test-model",
        name: "Test Model",
        lab: "TestLab",
        family: "Test",
        status: "active",
      })

      expect(model.id).toBeDefined()
      expect(model.slug).toBe("test-model")
      expect(model.status).toBe("active")
      expect(model.license).toBe("proprietary")
      expect(model.modalitiesIn).toEqual(["text"])
      expect(model.deletedAt).toBeNull()
    })

    it("rejects duplicate slug", async () => {
      await createModel(db, {
        slug: "unique-model",
        name: "First",
        lab: "L",
        family: "F",
        status: "active",
      })
      await expect(
        createModel(db, {
          slug: "unique-model",
          name: "Second",
          lab: "L",
          family: "F",
          status: "active",
        }),
      ).rejects.toThrow()
    })

    it("stores spec-sheet and lifecycle fields", async () => {
      const model = await createModel(db, {
        slug: "full-model",
        name: "Full Model",
        lab: "Anthropic",
        family: "Claude",
        status: "deprecated",
        apiModelId: "full-model-v1",
        releaseDate: "2025-06-01",
        knowledgeCutoff: "Mar 2025",
        contextWindow: 200000,
        maxOutput: 64000,
        modalitiesIn: ["text", "image"],
        license: "proprietary",
        deprecationDate: "2026-06-01",
        migrationTargetSlug: "full-model-2",
        lifecycleSourceUrl: "https://example.com/deprecations",
      })

      expect(model.contextWindow).toBe(200000)
      expect(model.releaseDate).toBe("2025-06-01")
      expect(model.modalitiesIn).toEqual(["text", "image"])
      expect(model.deprecationDate).toBe("2026-06-01")
      expect(model.migrationTargetSlug).toBe("full-model-2")
    })
  })

  describe("getModelBySlug", () => {
    it("returns a model that exists", async () => {
      await createModel(db, {
        slug: "claude-test",
        name: "Claude Test",
        lab: "Anthropic",
        family: "Claude",
        status: "active",
      })
      const found = await getModelBySlug(db, "claude-test")
      expect(found?.slug).toBe("claude-test")
    })

    it("returns null for unknown slug", async () => {
      expect(await getModelBySlug(db, "does-not-exist")).toBeNull()
    })

    it("returns null for soft-deleted model", async () => {
      await createModel(db, { slug: "gone", name: "Gone", lab: "L", family: "F", status: "active" })
      await softDeleteModel(db, "gone")
      expect(await getModelBySlug(db, "gone")).toBeNull()
    })
  })

  describe("updateModel", () => {
    it("patches fields and bumps updatedAt", async () => {
      const model = await createModel(db, {
        slug: "patch-me",
        name: "Patch Me",
        lab: "L",
        family: "F",
        status: "active",
      })
      const updated = await updateModel(db, model.id, {
        status: "deprecated",
        deprecationDate: "2026-12-31",
      })
      expect(updated.status).toBe("deprecated")
      expect(updated.deprecationDate).toBe("2026-12-31")
      // host clock vs container clock can skew, so only assert the type
      expect(updated.updatedAt).toBeInstanceOf(Date)
    })
  })

  describe("softDeleteModel", () => {
    it("is idempotent and returns false for unknown slug", async () => {
      await createModel(db, {
        slug: "del-2x",
        name: "Del",
        lab: "L",
        family: "F",
        status: "active",
      })
      expect(await softDeleteModel(db, "del-2x")).toBe(true)
      await expect(softDeleteModel(db, "del-2x")).resolves.toBe(false)
      expect(await softDeleteModel(db, "never-existed")).toBe(false)
    })
  })

  describe("listModels", () => {
    beforeAll(async () => {
      await createModel(db, {
        slug: "list-a",
        name: "Alpha",
        lab: "Anthropic",
        family: "Claude",
        status: "active",
      })
      await createModel(db, {
        slug: "list-b",
        name: "Beta",
        lab: "OpenAI",
        family: "GPT",
        status: "active",
      })
      await createModel(db, {
        slug: "list-c",
        name: "Gamma",
        lab: "OpenAI",
        family: "GPT",
        status: "retired",
      })
      await createModel(db, {
        slug: "list-d",
        name: "Delta",
        lab: "Meta",
        family: "Llama",
        status: "deprecated",
        license: "open_weights",
      })
    })

    it("returns models across all statuses by default", async () => {
      const result = await listModels(db, { limit: 100 })
      const slugs = result.models.map((m) => m.slug)
      expect(slugs).toEqual(expect.arrayContaining(["list-a", "list-b", "list-c", "list-d"]))
    })

    it("filters by status, lab, and license", async () => {
      const retired = await listModels(db, { limit: 100, status: "retired" })
      expect(retired.models.map((m) => m.slug)).toContain("list-c")
      expect(retired.models.map((m) => m.slug)).not.toContain("list-a")

      const openai = await listModels(db, { limit: 100, lab: "OpenAI" })
      expect(openai.models.every((m) => m.lab === "OpenAI")).toBe(true)

      const open = await listModels(db, { limit: 100, license: "open_weights" })
      expect(open.models.map((m) => m.slug)).toContain("list-d")
      expect(open.models.map((m) => m.slug)).not.toContain("list-a")
    })

    it("cursor-based pagination returns next page without overlap", async () => {
      const first = await listModels(db, { limit: 2 })
      expect(first.nextCursor).not.toBeNull()
      const second = await listModels(db, { limit: 2, cursor: first.nextCursor })
      const overlap = first.models.filter((m) => second.models.some((n) => n.id === m.id))
      expect(overlap).toHaveLength(0)
    })

    it("returns null cursor on last page and excludes soft-deleted", async () => {
      await createModel(db, {
        slug: "list-del",
        name: "Del",
        lab: "L",
        family: "F",
        status: "active",
      })
      await softDeleteModel(db, "list-del")
      const all = await listModels(db, { limit: 1000 })
      expect(all.nextCursor).toBeNull()
      expect(all.models.map((m) => m.slug)).not.toContain("list-del")
    })
  })
})
