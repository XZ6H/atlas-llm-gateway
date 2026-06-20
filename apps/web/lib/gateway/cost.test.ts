import { describe, expect, it } from "vitest"
import {
  type CandidateModel,
  type ModelPricing,
  blendedPerMtok,
  computeCost,
  recommendCheaper,
} from "./cost"

const opus: ModelPricing = { inputPerMtok: 5, outputPerMtok: 25, cachedInputPerMtok: 0.5 }

describe("computeCost", () => {
  it("computes input + output cost per million tokens", () => {
    // 1M prompt @ $5 + 1M completion @ $25 = $30
    expect(computeCost({ promptTokens: 1_000_000, completionTokens: 1_000_000 }, opus)).toBe(30)
  })

  it("bills cached tokens at the cached rate", () => {
    // 1M prompt, all cached @ $0.50 + 0 completion = $0.50
    expect(
      computeCost({ promptTokens: 1_000_000, completionTokens: 0, cachedTokens: 1_000_000 }, opus),
    ).toBe(0.5)
  })

  it("splits prompt into cached + uncached correctly", () => {
    // 1M prompt: 400k cached @0.5 (=0.2) + 600k @5 (=3.0); 100k completion @25 (=2.5) → 5.7
    const cost = computeCost(
      { promptTokens: 1_000_000, completionTokens: 100_000, cachedTokens: 400_000 },
      opus,
    )
    expect(cost).toBeCloseTo(5.7, 6)
  })

  it("falls back to input rate when no cached pricing exists", () => {
    const noCached: ModelPricing = { inputPerMtok: 2, outputPerMtok: 6, cachedInputPerMtok: null }
    // 1M cached prompt billed at input rate $2
    expect(
      computeCost(
        { promptTokens: 1_000_000, completionTokens: 0, cachedTokens: 1_000_000 },
        noCached,
      ),
    ).toBe(2)
  })

  it("clamps cached above prompt and ignores negatives", () => {
    expect(
      computeCost({ promptTokens: 1000, completionTokens: 0, cachedTokens: 999_999 }, opus),
    ).toBeGreaterThanOrEqual(0)
    expect(computeCost({ promptTokens: -5, completionTokens: -5 }, opus)).toBe(0)
  })
})

describe("blendedPerMtok", () => {
  it("blends input and output at the given ratio (default 3:1)", () => {
    // (5*3 + 25*1)/4 = 10
    expect(blendedPerMtok(opus)).toBe(10)
  })
})

describe("recommendCheaper", () => {
  const current: CandidateModel = {
    slug: "claude-opus-4-8",
    name: "Claude Opus 4.8",
    lab: "Anthropic",
    contextWindow: 1_000_000,
    pricing: opus,
  }
  const candidates: CandidateModel[] = [
    {
      slug: "claude-haiku-4-5",
      name: "Claude Haiku 4.5",
      lab: "Anthropic",
      contextWindow: 200_000, // smaller context — filtered out by default floor
      pricing: { inputPerMtok: 1, outputPerMtok: 5, cachedInputPerMtok: 0.1 },
    },
    {
      slug: "gemini-3-1-pro",
      name: "Gemini 3.1 Pro",
      lab: "Google DeepMind",
      contextWindow: 1_000_000,
      pricing: { inputPerMtok: 2, outputPerMtok: 12, cachedInputPerMtok: null }, // blended 4.5 < 10
    },
    {
      slug: "gpt-5-5",
      name: "GPT-5.5",
      lab: "OpenAI",
      contextWindow: 1_050_000,
      pricing: { inputPerMtok: 5, outputPerMtok: 30, cachedInputPerMtok: 0.5 }, // blended 11.25 > 10
    },
  ]

  it("recommends cheaper models with sufficient context, cheapest first", () => {
    const recs = recommendCheaper(current, candidates)
    expect(recs.map((r) => r.slug)).toEqual(["gemini-3-1-pro"])
    expect(recs[0]?.savingsPct).toBeCloseTo(55, 0) // (10-4.5)/10
  })

  it("includes a smaller-context model when the floor is relaxed", () => {
    const recs = recommendCheaper(current, candidates, { contextFloorRatio: 0 })
    expect(recs.map((r) => r.slug)).toContain("claude-haiku-4-5")
    // cheapest (haiku blended 2) sorts ahead of gemini (4.5)
    expect(recs[0]?.slug).toBe("claude-haiku-4-5")
  })

  it("never recommends the current model or pricier ones", () => {
    const recs = recommendCheaper(current, candidates)
    expect(recs.map((r) => r.slug)).not.toContain("claude-opus-4-8")
    expect(recs.map((r) => r.slug)).not.toContain("gpt-5-5")
  })
})
