import type { BenchmarkScore, Model, ModelFact, NewsArticle, PricingSnapshot } from "@/lib/schemas"
import { faker } from "@faker-js/faker"

// Seed faker for deterministic test output when needed
export const seedFaker = (seed: number) => faker.seed(seed)

const LABS = ["Anthropic", "OpenAI", "Google DeepMind", "Meta", "Mistral", "DeepSeek", "xAI"]
const BENCHMARKS = ["SWE-bench Verified", "GPQA Diamond", "MMLU-Pro", "AIME 2025", "Terminal-Bench"]

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10)
}

export function createModel(overrides: Partial<Model> = {}): Model {
  const name = `${faker.word.adjective()} ${faker.number.int({ min: 1, max: 9 })}`
  return {
    id: faker.string.uuid(),
    slug: faker.helpers.slugify(name).toLowerCase(),
    name,
    apiModelId: faker.helpers.slugify(name).toLowerCase(),
    lab: faker.helpers.arrayElement(LABS),
    family: faker.word.noun(),
    status: faker.helpers.arrayElement(["active", "deprecated", "retired"]),
    releaseDate: isoDate(faker.date.past()),
    knowledgeCutoff: "Jan 2026",
    contextWindow: faker.helpers.arrayElement([128000, 200000, 1000000]),
    maxOutput: faker.helpers.arrayElement([8192, 32000, 64000]),
    modalitiesIn: ["text", "image"],
    modalitiesOut: ["text"],
    license: faker.helpers.arrayElement(["proprietary", "open_weights"]),
    summary: faker.lorem.paragraphs(2),
    summaryStatus: "approved",
    announcementUrl: faker.internet.url(),
    docsUrl: faker.internet.url(),
    deprecationDate: null,
    retirementDate: null,
    migrationTargetSlug: null,
    lastVerifiedAt: faker.date.recent(),
    createdAt: faker.date.past(),
    updatedAt: faker.date.recent(),
    deletedAt: null,
    ...overrides,
  }
}

export function createPricingSnapshot(overrides: Partial<PricingSnapshot> = {}): PricingSnapshot {
  const input = faker.number.float({ min: 0.1, max: 20, fractionDigits: 2 })
  return {
    id: faker.string.uuid(),
    modelId: faker.string.uuid(),
    inputPerMtok: input,
    outputPerMtok: input * 4,
    cachedInputPerMtok: input / 10,
    effectiveDate: isoDate(faker.date.past()),
    sourceUrl: faker.internet.url(),
    ...overrides,
  }
}

export function createBenchmarkScore(overrides: Partial<BenchmarkScore> = {}): BenchmarkScore {
  return {
    id: faker.string.uuid(),
    modelId: faker.string.uuid(),
    benchmark: faker.helpers.arrayElement(BENCHMARKS),
    score: faker.number.float({ min: 30, max: 95, fractionDigits: 1 }),
    maxScore: 100,
    selfReported: faker.datatype.boolean(),
    sourceUrl: faker.internet.url(),
    ...overrides,
  }
}

export function createModelFact(overrides: Partial<ModelFact> = {}): ModelFact {
  return {
    id: faker.string.uuid(),
    modelId: faker.string.uuid(),
    fact: faker.lorem.sentence(),
    category: faker.helpers.arrayElement(["changelog", "capability", "trivia"]),
    sourceUrl: faker.internet.url(),
    verified: faker.datatype.boolean(),
    createdAt: faker.date.past(),
    ...overrides,
  }
}

export function createNewsArticle(overrides: Partial<NewsArticle> = {}): NewsArticle {
  return {
    id: faker.string.uuid(),
    modelId: faker.string.uuid(),
    title: faker.lorem.sentence(),
    summary: faker.lorem.paragraph(),
    url: faker.internet.url(),
    source: faker.company.name(),
    sentiment: faker.helpers.arrayElement(["positive", "neutral", "negative"]),
    publishedAt: faker.date.recent(),
    createdAt: faker.date.past(),
    ...overrides,
  }
}

// Convenience: create a model with all related data attached
export function createModelWithRelations(modelOverrides: Partial<Model> = {}) {
  const model = createModel(modelOverrides)
  return {
    model,
    pricing: [createPricingSnapshot({ modelId: model.id })],
    benchmarks: Array.from({ length: 3 }, () => createBenchmarkScore({ modelId: model.id })),
    facts: Array.from({ length: 3 }, () => createModelFact({ modelId: model.id, verified: true })),
    news: Array.from({ length: 2 }, () => createNewsArticle({ modelId: model.id })),
  }
}
