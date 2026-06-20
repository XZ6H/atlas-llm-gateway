import { type TestDb, createTestDb } from "@/__tests__/helpers/db"
// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { createModel } from "./models"
import { getNewsArticleByUrl, getNewsForModel, insertNewsArticle, listNewsArticles } from "./news"

describe("news DB queries", () => {
  let db: TestDb
  let teardown: () => Promise<void>
  let modelId: string

  beforeAll(async () => {
    ;({ db, teardown } = await createTestDb())
    const model = await createModel(db, {
      slug: "news-test-model",
      name: "News Test Model",
      lab: "Anthropic",
      family: "Claude",
      status: "active",
    })
    modelId = model.id
  }, 60_000)

  afterAll(async () => {
    await teardown()
  })

  describe("insertNewsArticle", () => {
    it("inserts an article and returns it", async () => {
      const article = await insertNewsArticle(db, {
        modelId,
        title: "Anthropic ships new flagship model",
        summary: "Major release with benchmark gains.",
        url: "https://example.com/article-1",
        source: "TechCrunch",
        sentiment: "positive",
        publishedAt: new Date("2026-01-15"),
      })

      expect(article.id).toBeDefined()
      expect(article.modelId).toBe(modelId)
      expect(article.sentiment).toBe("positive")
    })

    it("inserts article with null modelId (untagged)", async () => {
      const article = await insertNewsArticle(db, {
        modelId: null,
        title: "AI industry roundup",
        url: "https://example.com/article-roundup",
        source: "The Verge",
        sentiment: "neutral",
        publishedAt: new Date("2026-01-20"),
      })
      expect(article.modelId).toBeNull()
    })

    it("rejects duplicate URL", async () => {
      await insertNewsArticle(db, {
        modelId,
        title: "Unique URL article",
        url: "https://example.com/unique-url",
        source: "BBC",
        sentiment: "neutral",
        publishedAt: new Date("2026-01-10"),
      })
      await expect(
        insertNewsArticle(db, {
          modelId,
          title: "Duplicate",
          url: "https://example.com/unique-url",
          source: "CNN",
          sentiment: "neutral",
          publishedAt: new Date("2026-01-11"),
        }),
      ).rejects.toThrow()
    })
  })

  describe("getNewsArticleByUrl", () => {
    it("returns article by URL and null for unknown", async () => {
      const article = await getNewsArticleByUrl(db, "https://example.com/article-1")
      expect(article?.title).toBe("Anthropic ships new flagship model")
      expect(await getNewsArticleByUrl(db, "https://example.com/nope")).toBeNull()
    })
  })

  describe("getNewsForModel", () => {
    it("returns articles for a model sorted by publishedAt desc", async () => {
      const articles = await getNewsForModel(db, modelId)
      expect(articles.length).toBeGreaterThanOrEqual(1)
      expect(articles.every((a) => a.modelId === modelId)).toBe(true)
      for (let i = 1; i < articles.length; i++) {
        expect(articles[i - 1]!.publishedAt >= articles[i]!.publishedAt).toBe(true)
      }
    })

    it("respects limit and returns empty for a model with no news", async () => {
      const limited = await getNewsForModel(db, modelId, { limit: 1 })
      expect(limited.length).toBeLessThanOrEqual(1)

      const silent = await createModel(db, {
        slug: "no-news-model",
        name: "No News",
        lab: "L",
        family: "F",
        status: "active",
      })
      expect(await getNewsForModel(db, silent.id)).toHaveLength(0)
    })
  })

  describe("listNewsArticles", () => {
    it("paginates, filters by modelId and sentiment", async () => {
      const first = await listNewsArticles(db, { limit: 1 })
      expect(first.articles.length).toBeLessThanOrEqual(1)

      const byModel = await listNewsArticles(db, { limit: 100, modelId })
      expect(byModel.articles.every((a) => a.modelId === modelId)).toBe(true)

      const positive = await listNewsArticles(db, { limit: 100, sentiment: "positive" })
      expect(positive.articles.every((a) => a.sentiment === "positive")).toBe(true)

      const all = await listNewsArticles(db, { limit: 1000 })
      expect(all.nextCursor).toBeNull()
    })
  })
})
