import { describe, expect, it } from "vitest"
import {
  BenchmarkScoreSchema,
  ModelFactSchema,
  ModelListQuerySchema,
  ModelSchema,
  ModelStatusSchema,
  PricingSnapshotSchema,
} from "./model"

const validModel = {
  id: "8d9f7c3a-2b1e-4f5a-9c8d-7e6f5a4b3c2d",
  slug: "claude-opus-4-8",
  name: "Claude Opus 4.8",
  apiModelId: "claude-opus-4-8",
  lab: "Anthropic",
  family: "Claude",
  status: "active" as const,
  releaseDate: "2026-01-15",
  knowledgeCutoff: "Jan 2026",
  contextWindow: 200000,
  maxOutput: 64000,
  modalitiesIn: ["text", "image"],
  modalitiesOut: ["text"],
  license: "proprietary" as const,
  summary: "Anthropic's flagship frontier model.",
  summaryStatus: "approved" as const,
  announcementUrl: "https://www.anthropic.com/news/claude-opus-4-8",
  docsUrl: "https://docs.anthropic.com/en/docs/about-claude/models",
  deprecationDate: null,
  retirementDate: null,
  migrationTargetSlug: null,
  lastVerifiedAt: new Date(),
  createdAt: new Date(),
  updatedAt: new Date(),
  deletedAt: null,
}

describe("ModelSchema", () => {
  it("accepts a valid model", () => {
    expect(ModelSchema.parse(validModel)).toMatchObject({ slug: "claude-opus-4-8" })
  })

  it("rejects an invalid slug (uppercase / spaces)", () => {
    expect(() => ModelSchema.parse({ ...validModel, slug: "Claude Opus" })).toThrow()
  })

  it("rejects an unknown status", () => {
    expect(() => ModelSchema.parse({ ...validModel, status: "sunset" })).toThrow()
  })

  it("rejects an unknown modality", () => {
    expect(() => ModelSchema.parse({ ...validModel, modalitiesIn: ["text", "smell"] })).toThrow()
  })

  it("allows nullable spec fields for sparsely-documented models", () => {
    const sparse = {
      ...validModel,
      apiModelId: null,
      releaseDate: null,
      knowledgeCutoff: null,
      contextWindow: null,
      maxOutput: null,
      summary: null,
      summaryStatus: null,
      announcementUrl: null,
      docsUrl: null,
      lastVerifiedAt: null,
    }
    expect(ModelSchema.parse(sparse).contextWindow).toBeNull()
  })

  it("rejects a non-integer context window", () => {
    expect(() => ModelSchema.parse({ ...validModel, contextWindow: 128000.5 })).toThrow()
  })

  it("rejects a deprecated model without lifecycle dates being well-formed", () => {
    expect(() => ModelSchema.parse({ ...validModel, deprecationDate: "not-a-date" })).toThrow()
  })
})

describe("ModelStatusSchema", () => {
  it.each(["active", "deprecated", "retired"])("accepts %s", (s) => {
    expect(ModelStatusSchema.parse(s)).toBe(s)
  })
  it("rejects unknown values", () => {
    expect(() => ModelStatusSchema.parse("beta")).toThrow()
  })
})

describe("PricingSnapshotSchema", () => {
  const valid = {
    id: "8d9f7c3a-2b1e-4f5a-9c8d-7e6f5a4b3c2d",
    modelId: "8d9f7c3a-2b1e-4f5a-9c8d-7e6f5a4b3c2d",
    inputPerMtok: 15,
    outputPerMtok: 75,
    cachedInputPerMtok: 1.5,
    effectiveDate: "2026-01-15",
    sourceUrl: "https://docs.anthropic.com/en/docs/about-claude/pricing",
  }

  it("accepts a valid snapshot", () => {
    expect(PricingSnapshotSchema.parse(valid).inputPerMtok).toBe(15)
  })

  it("requires a source url — unsourced prices are never published", () => {
    expect(() => PricingSnapshotSchema.parse({ ...valid, sourceUrl: "" })).toThrow()
  })

  it("rejects negative prices", () => {
    expect(() => PricingSnapshotSchema.parse({ ...valid, inputPerMtok: -1 })).toThrow()
  })

  it("allows null cached-input price (not all providers offer caching)", () => {
    expect(PricingSnapshotSchema.parse({ ...valid, cachedInputPerMtok: null })).toBeTruthy()
  })
})

describe("BenchmarkScoreSchema", () => {
  const valid = {
    id: "8d9f7c3a-2b1e-4f5a-9c8d-7e6f5a4b3c2d",
    modelId: "8d9f7c3a-2b1e-4f5a-9c8d-7e6f5a4b3c2d",
    benchmark: "SWE-bench Verified",
    score: 74.5,
    maxScore: 100,
    selfReported: true,
    sourceUrl: "https://www.anthropic.com/news/claude-opus-4-8",
  }

  it("accepts a valid score", () => {
    expect(BenchmarkScoreSchema.parse(valid).score).toBe(74.5)
  })

  it("requires a source url — we only report published numbers", () => {
    expect(() => BenchmarkScoreSchema.parse({ ...valid, sourceUrl: "nope" })).toThrow()
  })

  it("requires selfReported to be present (provenance is mandatory)", () => {
    const { selfReported: _dropped, ...withoutFlag } = valid
    expect(() => BenchmarkScoreSchema.parse(withoutFlag)).toThrow()
  })
})

describe("ModelFactSchema", () => {
  it("accepts a valid fact and rejects a missing source", () => {
    const valid = {
      id: "8d9f7c3a-2b1e-4f5a-9c8d-7e6f5a4b3c2d",
      modelId: "8d9f7c3a-2b1e-4f5a-9c8d-7e6f5a4b3c2d",
      fact: "First model in the Mythos tier.",
      category: "trivia" as const,
      sourceUrl: "https://www.anthropic.com/news/claude-fable-5-mythos-5",
      verified: true,
      createdAt: new Date(),
    }
    expect(ModelFactSchema.parse(valid).category).toBe("trivia")
    expect(() => ModelFactSchema.parse({ ...valid, sourceUrl: "" })).toThrow()
  })
})

describe("ModelListQuerySchema", () => {
  it("applies defaults", () => {
    const parsed = ModelListQuerySchema.parse({})
    expect(parsed.limit).toBe(20)
    expect(parsed.sortBy).toBe("releaseDate")
    expect(parsed.sortDir).toBe("desc")
  })

  it("caps limit at 100", () => {
    expect(() => ModelListQuerySchema.parse({ limit: 101 })).toThrow()
  })

  it("accepts lab and status filters", () => {
    const parsed = ModelListQuerySchema.parse({ lab: "Anthropic", status: "active" })
    expect(parsed.lab).toBe("Anthropic")
    expect(parsed.status).toBe("active")
  })
})
