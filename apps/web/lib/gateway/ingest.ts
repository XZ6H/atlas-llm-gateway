import { getActiveApiKeyByRaw, touchApiKey } from "@/lib/db/api-keys"
import { getPricingForApiModel } from "@/lib/db/model-pricing"
import { insertRequestLog, monthlyRequestCount } from "@/lib/db/request-logs"
import { getUserById } from "@/lib/db/users"
import type { Plan } from "@/lib/schemas/account"
import type { AnyPgDb } from "@of-fandom/db"
import { z } from "zod"
import { computeCost } from "./cost"
import { planLimits } from "./plans"
import { resolveRoute } from "./providers"

/**
 * Async observability ingest — the default, off-critical-path integration (ADR-010).
 * The customer's app calls the provider directly; it fires usage events here fire-and-forget.
 * We compute cost from cited pricing and record request_logs. Nothing here can break the
 * customer's app — a failure just means a missing log line.
 */

const IngestEventSchema = z.object({
  model: z.string().min(1).max(200),
  provider: z.string().min(1).max(50).optional(),
  promptTokens: z.number().int().min(0).default(0),
  completionTokens: z.number().int().min(0).default(0),
  cachedTokens: z.number().int().min(0).optional(),
  latencyMs: z.number().int().min(0).default(0),
  status: z.number().int().default(200),
  streamed: z.boolean().optional(),
})

const IngestBodySchema = z.union([
  IngestEventSchema,
  z.object({ events: z.array(IngestEventSchema).min(1).max(500) }),
])

type OpenAiError = { error: { message: string; type: string; code?: string } }
function err(status: number, message: string, type: string, code?: string): Response {
  const body: OpenAiError = { error: { message, type, ...(code ? { code } : {}) } }
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  })
}

function extractBearer(authorization: string | null): string | null {
  return authorization?.match(/^Bearer\s+(.+)$/i)?.[1]?.trim() ?? null
}

export async function runIngest(
  db: AnyPgDb,
  args: {
    authorization: string | null
    body: unknown
    overrides?: { monthlyRequestLimit?: number }
  },
): Promise<Response> {
  const rawKey = extractBearer(args.authorization)
  if (!rawKey) return err(401, "Missing Atlas API key.", "authentication_error")
  const apiKey = await getActiveApiKeyByRaw(db, rawKey)
  if (!apiKey) return err(401, "Invalid or revoked Atlas API key.", "authentication_error")
  const user = await getUserById(db, apiKey.userId)
  if (!user) return err(401, "Account not found for key.", "authentication_error")

  const parsed = IngestBodySchema.safeParse(args.body)
  if (!parsed.success) {
    return err(400, "Body must be an event or { events: [...] }.", "invalid_request_error")
  }
  const events = "events" in parsed.data ? parsed.data.events : [parsed.data]

  // Plan quota (logged requests/mo). Reject the batch if it would exceed; async clients retry later.
  const limits = planLimits(user.plan as Plan)
  const monthlyRequestLimit = args.overrides?.monthlyRequestLimit ?? limits.monthlyRequests
  if (Number.isFinite(monthlyRequestLimit)) {
    const used = await monthlyRequestCount(db, user.id)
    if (used + events.length > monthlyRequestLimit) {
      return err(
        429,
        `Monthly request limit (${monthlyRequestLimit}) would be exceeded. Upgrade to Pro.`,
        "rate_limit_error",
        "plan_quota_exceeded",
      )
    }
  }

  let ingested = 0
  let totalCost = 0
  for (const e of events) {
    // resolve provider (prefer explicit, else infer); be lenient — never reject a single event
    let provider = e.provider ?? "unknown"
    let providerModelId = e.model
    try {
      const r = resolveRoute(e.model)
      provider = e.provider ?? r.provider
      providerModelId = r.providerModelId
    } catch {
      // unroutable id: keep the raw model + provided/unknown provider, price if we can
    }

    const priced = await getPricingForApiModel(db, providerModelId)
    const cost = priced
      ? computeCost(
          {
            promptTokens: e.promptTokens,
            completionTokens: e.completionTokens,
            ...(e.cachedTokens !== undefined && { cachedTokens: e.cachedTokens }),
          },
          priced.pricing,
        )
      : 0
    totalCost += cost

    try {
      await insertRequestLog(db, {
        userId: user.id,
        apiKeyId: apiKey.id,
        provider,
        model: providerModelId,
        promptTokens: e.promptTokens,
        completionTokens: e.completionTokens,
        costUsd: cost,
        latencyMs: e.latencyMs,
        status: e.status,
        ...(e.cachedTokens !== undefined && { cachedTokens: e.cachedTokens }),
        ...(e.streamed !== undefined && { streamed: e.streamed }),
      })
      ingested++
    } catch {
      // metering must never throw back to the client app
    }
  }

  touchApiKey(db, apiKey.id).catch(() => {})
  return Response.json({ ingested, cost_usd: Math.round(totalCost * 1e6) / 1e6 })
}
