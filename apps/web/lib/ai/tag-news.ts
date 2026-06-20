import { z } from "zod"

/**
 * Tag a news article to AI models and assign sentiment via Claude.
 * Canonical contract: packages/ai-prompts/specs/tag-news-article.yaml (v2.0).
 */

export type KnownModel = { slug: string; name: string; lab: string; apiModelId?: string | null }

const TagResultSchema = z.object({
  model_slugs: z.array(z.string()),
  sentiment: z.enum(["positive", "neutral", "negative"]),
  confidence: z.number().min(0).max(1),
})

export type TagResult = {
  modelSlugs: string[]
  sentiment: "positive" | "neutral" | "negative"
  confidence: number
}

const SYSTEM_PROMPT = `You are an article tagging assistant for an AI-model wiki. Given a news article, identify
which AI models (if any) it is primarily about and assign a sentiment.

Only tag models that are clearly the MAIN SUBJECT — not passing mentions. An article
about a lab in general (funding, lawsuits, leadership) is tagged to a model only if a
specific model is central to the story.

Return valid JSON:
{
  "model_slugs": ["<slug>", ...],
  "sentiment": "<positive|neutral|negative>",
  "confidence": <0.0-1.0>
}

Sentiment guide:
- positive: release, benchmark win, price cut, capability gain
- negative: regression, safety incident, deprecation, criticism
- neutral: factual reporting, neither positive nor negative

Return empty model_slugs array if no model is clearly the main subject.`

const ANTHROPIC_ENDPOINT = "https://api.anthropic.com/v1/messages"
const ANTHROPIC_VERSION = "2023-06-01"

function extractJson(text: string): unknown {
  const trimmed = text.trim()
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]+?)\s*```/)
  return JSON.parse(fenced?.[1] ?? trimmed)
}

function buildUserMessage(
  title: string,
  url: string,
  contentSnippet: string,
  knownModels: KnownModel[],
): string {
  const modelsText =
    knownModels
      .map(
        (m) =>
          `  - slug=${m.slug}, name=${m.name}, lab=${m.lab}${m.apiModelId ? `, api_id=${m.apiModelId}` : ""}`,
      )
      .join("\n") || "  (none)"
  return `Title: ${title}\nURL: ${url}\n\nContent snippet:\n${contentSnippet}\n\nKnown models:\n${modelsText}`
}

export async function tagArticle({
  title,
  url,
  contentSnippet,
  knownModels,
  apiKey,
  model = "claude-haiku-4-5-20251001",
  maxTokens = 256,
}: {
  title: string
  url: string
  contentSnippet: string
  knownModels: KnownModel[]
  apiKey: string
  model?: string
  maxTokens?: number
}): Promise<TagResult> {
  const res = await fetch(ANTHROPIC_ENDPOINT, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": ANTHROPIC_VERSION,
    },
    body: JSON.stringify({
      model,
      max_tokens: maxTokens,
      system: SYSTEM_PROMPT,
      messages: [
        { role: "user", content: buildUserMessage(title, url, contentSnippet, knownModels) },
      ],
    }),
  })

  if (!res.ok) {
    throw new Error(`Anthropic request failed: ${res.status} ${res.statusText}`)
  }

  const body = (await res.json()) as { content: { type: string; text: string }[] }
  const raw = body.content[0]?.text ?? ""
  const parsed = TagResultSchema.parse(extractJson(raw))

  return {
    modelSlugs: parsed.model_slugs,
    sentiment: parsed.sentiment,
    confidence: parsed.confidence,
  }
}
