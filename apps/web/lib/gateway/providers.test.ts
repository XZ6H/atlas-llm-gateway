import { describe, expect, it } from "vitest"
import { PROVIDER_BASE_URLS, UnroutableModelError, resolveRoute } from "./providers"

describe("resolveRoute", () => {
  it("routes an explicit provider prefix and strips it", () => {
    const r = resolveRoute("openai/gpt-5.5")
    expect(r.provider).toBe("openai")
    expect(r.providerModelId).toBe("gpt-5.5")
    expect(r.baseUrl).toBe(PROVIDER_BASE_URLS.openai)
  })

  it("accepts provider aliases (gemini -> google, x-ai -> xai)", () => {
    expect(resolveRoute("gemini/gemini-3.1-pro").provider).toBe("google")
    expect(resolveRoute("x-ai/grok-4").provider).toBe("xai")
  })

  it("keeps the remainder for openrouter's vendor/model scheme", () => {
    const r = resolveRoute("openrouter/anthropic/claude-opus-4-8")
    expect(r.provider).toBe("openrouter")
    expect(r.providerModelId).toBe("anthropic/claude-opus-4-8")
  })

  it("infers provider from a bare model id", () => {
    expect(resolveRoute("claude-opus-4-8").provider).toBe("anthropic")
    expect(resolveRoute("gpt-5.5").provider).toBe("openai")
    expect(resolveRoute("gemini-3.1-pro").provider).toBe("google")
    expect(resolveRoute("grok-4").provider).toBe("xai")
    expect(resolveRoute("deepseek-chat").provider).toBe("deepseek")
  })

  it("throws UnroutableModelError for unknown bare ids and empty input", () => {
    expect(() => resolveRoute("mistral-large")).toThrow(UnroutableModelError)
    expect(() => resolveRoute("")).toThrow(UnroutableModelError)
    expect(() => resolveRoute("openai/")).toThrow(UnroutableModelError)
  })
})
