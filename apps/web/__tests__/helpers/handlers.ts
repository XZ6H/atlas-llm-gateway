import { http, HttpResponse } from "msw"
import { setupServer } from "msw/node"

// Default MSW handlers — mock all external HTTP calls used in tests.
// These cover Anthropic API, NewsAPI, Apify. Never make real network calls in tests.
export const defaultHandlers = [
  // Anthropic Claude API
  http.post("https://api.anthropic.com/v1/messages", () => {
    return HttpResponse.json({
      id: "msg_test",
      type: "message",
      role: "assistant",
      content: [{ type: "text", text: '{"facts":[],"confidence":0.9}' }],
      model: "claude-sonnet-4-6",
      stop_reason: "end_turn",
      usage: { input_tokens: 100, output_tokens: 50 },
    })
  }),

  // NewsAPI
  http.get("https://newsapi.org/v2/everything", () => {
    return HttpResponse.json({
      status: "ok",
      totalResults: 0,
      articles: [],
    })
  }),

  // Apify
  http.post("https://api.apify.com/v2/acts/:actorId/runs", () => {
    return HttpResponse.json({
      data: { id: "run_test", status: "SUCCEEDED" },
    })
  }),

  http.get("https://api.apify.com/v2/actor-runs/:runId/dataset/items", () => {
    return HttpResponse.json({ data: { items: [] } })
  }),

  // Meilisearch
  http.post("http://localhost:7700/indexes/:index/search", () => {
    return HttpResponse.json({ hits: [], totalHits: 0, query: "" })
  }),
]

export const server = setupServer(...defaultHandlers)
