import type { Provider } from "@/lib/schemas/account"

/**
 * Provider routing for the OpenAI-compatible gateway — see ADR-007.
 * Every provider below exposes an OpenAI-compatible /chat/completions under its base URL.
 */
export const PROVIDER_BASE_URLS: Record<Provider, string> = {
  openai: "https://api.openai.com/v1",
  anthropic: "https://api.anthropic.com/v1",
  google: "https://generativelanguage.googleapis.com/v1beta/openai",
  groq: "https://api.groq.com/openai/v1",
  openrouter: "https://openrouter.ai/api/v1",
  xai: "https://api.x.ai/v1",
  deepseek: "https://api.deepseek.com/v1",
}

const PROVIDERS = Object.keys(PROVIDER_BASE_URLS) as Provider[]

// Prefix aliases accepted in "<provider>/<model>" routing.
const PROVIDER_ALIASES: Record<string, Provider> = {
  openai: "openai",
  anthropic: "anthropic",
  google: "google",
  "google-ai": "google",
  gemini: "google",
  groq: "groq",
  openrouter: "openrouter",
  xai: "xai",
  "x-ai": "xai",
  deepseek: "deepseek",
}

// Inference from a bare model id when no explicit provider prefix is given.
const MODEL_PREFIX_TO_PROVIDER: { test: RegExp; provider: Provider }[] = [
  { test: /^(gpt-|o1|o3|o4|chatgpt|text-|davinci)/i, provider: "openai" },
  { test: /^claude/i, provider: "anthropic" },
  { test: /^gemini/i, provider: "google" },
  { test: /^grok/i, provider: "xai" },
  { test: /^deepseek/i, provider: "deepseek" },
]

export type ResolvedRoute = {
  provider: Provider
  /** The model id to send to the provider (provider-native, prefix stripped). */
  providerModelId: string
  baseUrl: string
}

export class UnroutableModelError extends Error {
  constructor(public readonly model: string) {
    super(
      `Cannot route model "${model}". Prefix it with a provider (e.g. "openai/gpt-5.5", "anthropic/claude-opus-4-8") or use a recognized model id.`,
    )
    this.name = "UnroutableModelError"
  }
}

/**
 * Resolve an OpenAI-compatible `model` field to a provider + provider-native model id.
 *  - Explicit:  "openai/gpt-5.5"            → openai,  "gpt-5.5"
 *  - Explicit:  "openrouter/anthropic/x"    → openrouter, "anthropic/x" (keeps remainder)
 *  - Inferred:  "claude-opus-4-8"           → anthropic, "claude-opus-4-8"
 */
export function resolveRoute(model: string): ResolvedRoute {
  const trimmed = model.trim()
  if (!trimmed) throw new UnroutableModelError(model)

  const slash = trimmed.indexOf("/")
  if (slash > 0) {
    const maybeProvider = trimmed.slice(0, slash).toLowerCase()
    const provider = PROVIDER_ALIASES[maybeProvider]
    if (provider) {
      const remainder = trimmed.slice(slash + 1)
      if (!remainder) throw new UnroutableModelError(model)
      return { provider, providerModelId: remainder, baseUrl: PROVIDER_BASE_URLS[provider] }
    }
    // A slash but unknown prefix (e.g. a bare "anthropic/claude" sent to openrouter-style):
    // fall through to inference on the whole string.
  }

  for (const { test, provider } of MODEL_PREFIX_TO_PROVIDER) {
    if (test.test(trimmed)) {
      return { provider, providerModelId: trimmed, baseUrl: PROVIDER_BASE_URLS[provider] }
    }
  }

  throw new UnroutableModelError(model)
}

export function isProvider(value: string): value is Provider {
  return (PROVIDERS as string[]).includes(value)
}
