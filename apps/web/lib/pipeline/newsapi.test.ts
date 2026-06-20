import { server } from "@/__tests__/helpers/handlers"
import { http, HttpResponse } from "msw"
import { describe, expect, it } from "vitest"
import { fetchArticles } from "./newsapi"

const ENDPOINT = "https://newsapi.org/v2/everything"

describe("fetchArticles", () => {
  it("maps NewsAPI response to the internal article shape", async () => {
    server.use(
      http.get(ENDPOINT, () =>
        HttpResponse.json({
          status: "ok",
          totalResults: 1,
          articles: [
            {
              title: "Claude Atlas 1 sets benchmark record",
              url: "https://news.example/sophie-record",
              description: "Anthropic announced the new flagship model.",
              publishedAt: "2025-01-15T10:00:00Z",
              source: { name: "Example News" },
            },
          ],
        }),
      ),
    )

    const articles = await fetchArticles({ query: "Sophie Rain", apiKey: "test-key" })

    expect(articles).toEqual([
      {
        title: "Claude Atlas 1 sets benchmark record",
        url: "https://news.example/sophie-record",
        description: "Anthropic announced the new flagship model.",
        publishedAt: "2025-01-15T10:00:00Z",
        sourceName: "Example News",
      },
    ])
  })

  it("drops articles missing a title or url", async () => {
    server.use(
      http.get(ENDPOINT, () =>
        HttpResponse.json({
          status: "ok",
          totalResults: 3,
          articles: [
            {
              title: "",
              url: "https://news.example/no-title",
              description: "x",
              publishedAt: "2025-01-01T00:00:00Z",
              source: { name: "S" },
            },
            {
              title: "No URL",
              url: "",
              description: "x",
              publishedAt: "2025-01-01T00:00:00Z",
              source: { name: "S" },
            },
            {
              title: "Good",
              url: "https://news.example/good",
              description: "x",
              publishedAt: "2025-01-01T00:00:00Z",
              source: { name: "S" },
            },
          ],
        }),
      ),
    )

    const articles = await fetchArticles({ query: "anything", apiKey: "test-key" })

    expect(articles).toHaveLength(1)
    expect(articles[0]?.url).toBe("https://news.example/good")
  })

  it("sends the query, api key, and sort params", async () => {
    let captured: URL | undefined
    let apiKeyHeader: string | null = null
    server.use(
      http.get(ENDPOINT, ({ request }) => {
        captured = new URL(request.url)
        apiKeyHeader = request.headers.get("x-api-key")
        return HttpResponse.json({ status: "ok", totalResults: 0, articles: [] })
      }),
    )

    await fetchArticles({ query: "Mia Khalifa", pageSize: 5, apiKey: "secret-key" })

    expect(captured?.searchParams.get("q")).toBe("Mia Khalifa")
    expect(captured?.searchParams.get("pageSize")).toBe("5")
    expect(captured?.searchParams.get("sortBy")).toBe("publishedAt")
    expect(captured?.searchParams.get("language")).toBe("en")
    expect(apiKeyHeader).toBe("secret-key")
  })
})
