import { server } from "@/__tests__/helpers/handlers"
import { http, HttpResponse } from "msw"
import { describe, expect, it } from "vitest"
import { tagArticle } from "./tag-news"

const ANTHROPIC = "https://api.anthropic.com/v1/messages"

function claudeText(text: string) {
  return HttpResponse.json({
    id: "msg_test",
    type: "message",
    role: "assistant",
    content: [{ type: "text", text }],
    model: "claude-haiku-4-5-20251001",
    stop_reason: "end_turn",
    usage: { input_tokens: 50, output_tokens: 20 },
  })
}

const KNOWN = [
  {
    slug: "claude-opus-4-8",
    name: "Claude Opus 4.8",
    lab: "Anthropic",
    apiModelId: "claude-opus-4-8",
  },
  { slug: "gpt-5", name: "GPT-5", lab: "OpenAI", apiModelId: "gpt-5" },
]

const article = {
  title: "Claude Opus 4.8 tops SWE-bench Verified",
  url: "https://news.example/opus",
  contentSnippet: "Anthropic announced that Claude Opus 4.8 achieved...",
  knownModels: KNOWN,
}

describe("tagArticle", () => {
  it("returns the tagged models, sentiment, and confidence", async () => {
    server.use(
      http.post(ANTHROPIC, () =>
        claudeText('{"model_slugs":["claude-opus-4-8"],"sentiment":"positive","confidence":0.97}'),
      ),
    )

    const result = await tagArticle({ ...article, apiKey: "test-key" })

    expect(result).toEqual({
      modelSlugs: ["claude-opus-4-8"],
      sentiment: "positive",
      confidence: 0.97,
    })
  })

  it("returns an empty match when no model is the subject", async () => {
    server.use(
      http.post(ANTHROPIC, () =>
        claudeText('{"model_slugs":[],"sentiment":"neutral","confidence":0.8}'),
      ),
    )

    const result = await tagArticle({ ...article, apiKey: "test-key" })
    expect(result.modelSlugs).toEqual([])
    expect(result.sentiment).toBe("neutral")
  })

  it("extracts JSON wrapped in a ```json fence", async () => {
    server.use(
      http.post(ANTHROPIC, () =>
        claudeText(
          '```json\n{"model_slugs":["gpt-5"],"sentiment":"negative","confidence":0.6}\n```',
        ),
      ),
    )

    const result = await tagArticle({ ...article, apiKey: "test-key" })
    expect(result.modelSlugs).toEqual(["gpt-5"])
    expect(result.sentiment).toBe("negative")
  })

  it("throws on malformed (non-JSON) Claude output", async () => {
    server.use(http.post(ANTHROPIC, () => claudeText("I could not tag this article.")))
    await expect(tagArticle({ ...article, apiKey: "test-key" })).rejects.toThrow()
  })

  it("throws when required fields are missing", async () => {
    server.use(http.post(ANTHROPIC, () => claudeText('{"sentiment":"positive"}')))
    await expect(tagArticle({ ...article, apiKey: "test-key" })).rejects.toThrow()
  })
})
