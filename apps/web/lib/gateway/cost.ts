/**
 * Cost engine — turns token usage into USD using Atlas's cited pricing, and
 * recommends cheaper models. Pure functions; pricing rows are passed in (the
 * caller loads them from pricing_snapshots). All prices are USD per 1M tokens.
 */

export type ModelPricing = {
  inputPerMtok: number
  outputPerMtok: number
  /** null when the provider doesn't offer cached-input pricing */
  cachedInputPerMtok: number | null
}

export type TokenUsage = {
  promptTokens: number
  completionTokens: number
  /** subset of promptTokens served from cache (billed at the cached rate) */
  cachedTokens?: number
}

const MTOK = 1_000_000

/** USD cost of one request. Cached tokens bill at the cached rate (fallback: input rate). */
export function computeCost(usage: TokenUsage, pricing: ModelPricing): number {
  const prompt = Math.max(0, usage.promptTokens)
  const completion = Math.max(0, usage.completionTokens)
  const cached = Math.min(Math.max(0, usage.cachedTokens ?? 0), prompt)
  const uncachedPrompt = prompt - cached

  const cachedRate = pricing.cachedInputPerMtok ?? pricing.inputPerMtok
  const cost =
    (uncachedPrompt / MTOK) * pricing.inputPerMtok +
    (cached / MTOK) * cachedRate +
    (completion / MTOK) * pricing.outputPerMtok

  // round to 6 dp (matches request_logs.cost_usd precision)
  return Math.round(cost * 1e6) / 1e6
}

export type CandidateModel = {
  slug: string
  name: string
  lab: string
  contextWindow: number | null
  pricing: ModelPricing
}

/**
 * Blended $/Mtok at a given input:output ratio (default 3:1 input:output, a common
 * production mix). Used to rank models on a single comparable price number.
 */
export function blendedPerMtok(pricing: ModelPricing, inputRatio = 3, outputRatio = 1): number {
  const total = inputRatio + outputRatio
  return (pricing.inputPerMtok * inputRatio + pricing.outputPerMtok * outputRatio) / total
}

export type Recommendation = {
  slug: string
  name: string
  lab: string
  blendedPerMtok: number
  savingsPct: number
}

/**
 * Cheaper alternatives to `current`, ranked cheapest-first. A candidate qualifies if it
 * is strictly cheaper on blended price and offers at least `contextFloorRatio` of the
 * current context window (so we don't recommend a model that can't hold the workload).
 */
export function recommendCheaper(
  current: CandidateModel,
  candidates: CandidateModel[],
  opts: {
    inputRatio?: number
    outputRatio?: number
    minSavingsPct?: number
    contextFloorRatio?: number
  } = {},
): Recommendation[] {
  const { inputRatio = 3, outputRatio = 1, minSavingsPct = 5, contextFloorRatio = 1 } = opts
  const currentBlended = blendedPerMtok(current.pricing, inputRatio, outputRatio)
  if (currentBlended <= 0) return []

  const minContext = current.contextWindow != null ? current.contextWindow * contextFloorRatio : 0

  return candidates
    .filter((c) => c.slug !== current.slug)
    .filter((c) => (c.contextWindow ?? 0) >= minContext)
    .map((c) => {
      const blended = blendedPerMtok(c.pricing, inputRatio, outputRatio)
      const savingsPct = ((currentBlended - blended) / currentBlended) * 100
      return { slug: c.slug, name: c.name, lab: c.lab, blendedPerMtok: blended, savingsPct }
    })
    .filter((r) => r.savingsPct >= minSavingsPct)
    .sort((a, b) => a.blendedPerMtok - b.blendedPerMtok)
}
