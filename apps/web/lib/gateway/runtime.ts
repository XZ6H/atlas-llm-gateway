import { getActiveApiKeyByRaw, touchApiKey } from "@/lib/db/api-keys"
import { getDecryptedProviderKey } from "@/lib/db/credentials"
import { getPricingForApiModel } from "@/lib/db/model-pricing"
import { insertRequestLog, monthlyRequestCount, monthlySpendForApiKey } from "@/lib/db/request-logs"
import { getUserById } from "@/lib/db/users"
import type { Plan, Provider } from "@/lib/schemas/account"
import type { AnyPgDb } from "@of-fandom/db"
import { computeCost } from "./cost"
import { planLimits } from "./plans"
import { UnroutableModelError, resolveRoute } from "./providers"

/**
 * Core of the OpenAI-compatible gateway — see specs/features/gateway/SPECIFY.md.
 * Extracted from the route handler so it is directly testable (MSW + testcontainers).
 */

export type GatewayDeps = {
  /** override for tests; defaults to global fetch */
  fetchImpl?: typeof fetch
}

type OpenAiError = { error: { message: string; type: string; code?: string } }

function errorResponse(status: number, message: string, type: string, code?: string): Response {
  const body: OpenAiError = { error: { message, type, ...(code ? { code } : {}) } }
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  })
}

function extractBearer(authorization: string | null): string | null {
  if (!authorization) return null
  const m = authorization.match(/^Bearer\s+(.+)$/i)
  return m?.[1]?.trim() ?? null
}

type Usage = { promptTokens: number; completionTokens: number; cachedTokens: number }

function parseUsage(usage: unknown): Usage {
  const u = (usage ?? {}) as {
    prompt_tokens?: number
    completion_tokens?: number
    prompt_tokens_details?: { cached_tokens?: number }
  }
  return {
    promptTokens: u.prompt_tokens ?? 0,
    completionTokens: u.completion_tokens ?? 0,
    cachedTokens: u.prompt_tokens_details?.cached_tokens ?? 0,
  }
}

/**
 * Run a gateway chat-completions request end-to-end.
 * Returns a Response (OpenAI-compatible on success, OpenAI-style error JSON on failure).
 */
export async function runGatewayRequest(
  db: AnyPgDb,
  args: {
    authorization: string | null
    body: unknown
    deps?: GatewayDeps
    /** test-only seam to exercise the plan-quota branch without 10k inserts */
    overrides?: { monthlyRequestLimit?: number }
  },
): Promise<Response> {
  const doFetch = args.deps?.fetchImpl ?? fetch
  const startedAt = Date.now()

  // 1. Authenticate Atlas key
  const rawKey = extractBearer(args.authorization)
  if (!rawKey) {
    return errorResponse(
      401,
      "Missing API key. Pass 'Authorization: Bearer atlas_sk_…'.",
      "authentication_error",
    )
  }
  const apiKey = await getActiveApiKeyByRaw(db, rawKey)
  if (!apiKey) {
    return errorResponse(401, "Invalid or revoked Atlas API key.", "authentication_error")
  }
  const user = await getUserById(db, apiKey.userId)
  if (!user) {
    return errorResponse(401, "Account not found for key.", "authentication_error")
  }

  // 2. Validate body + resolve route
  const body = args.body as { model?: unknown; stream?: unknown } | null
  if (!body || typeof body !== "object" || typeof body.model !== "string") {
    return errorResponse(
      400,
      "Request body must include a string 'model'.",
      "invalid_request_error",
    )
  }
  const wantsStream = body.stream === true
  let route: ReturnType<typeof resolveRoute>
  try {
    route = resolveRoute(body.model)
  } catch (e) {
    if (e instanceof UnroutableModelError) {
      return errorResponse(400, e.message, "invalid_request_error", "model_not_routable")
    }
    throw e
  }

  // 3. Plan quota
  const limits = planLimits(user.plan as Plan)
  const monthlyRequestLimit = args.overrides?.monthlyRequestLimit ?? limits.monthlyRequests
  if (Number.isFinite(monthlyRequestLimit)) {
    const used = await monthlyRequestCount(db, user.id)
    if (used >= monthlyRequestLimit) {
      return errorResponse(
        429,
        `Monthly request limit (${monthlyRequestLimit}) reached. Upgrade to Pro for unlimited requests.`,
        "rate_limit_error",
        "plan_quota_exceeded",
      )
    }
  }

  // 4. Per-key budget (Pro+ feature; enforced whenever a cap is set)
  if (apiKey.budgetUsdMonthly != null) {
    const cap = Number(apiKey.budgetUsdMonthly)
    const spent = await monthlySpendForApiKey(db, apiKey.id)
    if (spent >= cap) {
      return errorResponse(
        402,
        `Monthly budget of $${cap.toFixed(2)} for this key has been reached.`,
        "insufficient_quota",
        "budget_exceeded",
      )
    }
  }

  // 5. Decrypt the user's provider key
  const providerKey = await getDecryptedProviderKey(db, user.id, route.provider as Provider)
  if (!providerKey) {
    return errorResponse(
      400,
      `No ${route.provider} API key on file. Add one in your Atlas dashboard.`,
      "invalid_request_error",
      "provider_key_missing",
    )
  }

  // 6. Forward to the provider's OpenAI-compatible endpoint
  const forwardBody: Record<string, unknown> = {
    ...(body as Record<string, unknown>),
    model: route.providerModelId,
  }
  if (wantsStream) {
    // ask providers to include a usage chunk so we can meter the stream
    forwardBody.stream_options = { include_usage: true }
  }

  let providerResp: Response
  try {
    providerResp = await doFetch(`${route.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${providerKey}`,
      },
      body: JSON.stringify(forwardBody),
    })
  } catch (e) {
    const ms = Date.now() - startedAt
    await safeLog(db, {
      userId: user.id,
      apiKeyId: apiKey.id,
      provider: route.provider,
      model: route.providerModelId,
      costUsd: 0,
      latencyMs: ms,
      status: 502,
      streamed: wantsStream,
    })
    return errorResponse(
      502,
      `Upstream provider request failed: ${(e as Error).message}`,
      "api_error",
    )
  }

  // resolve cited pricing once (used by both paths)
  const priced = await getPricingForApiModel(db, route.providerModelId)
  touchApiKey(db, apiKey.id).catch(() => {})

  // ── Non-streaming ──
  if (!wantsStream) {
    const text = await providerResp.text()
    const ms = Date.now() - startedAt
    let usage: Usage = { promptTokens: 0, completionTokens: 0, cachedTokens: 0 }
    try {
      usage = parseUsage((JSON.parse(text) as { usage?: unknown }).usage)
    } catch {
      // provider returned non-JSON (often an error body) — log with zero usage
    }
    const cost = priced ? computeCost(usage, priced.pricing) : 0
    await safeLog(db, {
      userId: user.id,
      apiKeyId: apiKey.id,
      provider: route.provider,
      model: route.providerModelId,
      promptTokens: usage.promptTokens,
      completionTokens: usage.completionTokens,
      cachedTokens: usage.cachedTokens,
      costUsd: cost,
      latencyMs: ms,
      status: providerResp.status,
      streamed: false,
    })
    return new Response(text, {
      status: providerResp.status,
      headers: {
        "content-type": providerResp.headers.get("content-type") ?? "application/json",
        "x-atlas-provider": route.provider,
        "x-atlas-cost-usd": cost.toFixed(6),
      },
    })
  }

  // ── Streaming: pass through SSE, capture the usage chunk, log on completion ──
  if (!providerResp.body) {
    return errorResponse(502, "Upstream returned no stream body.", "api_error")
  }
  const reader = providerResp.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ""
  let usage: Usage = { promptTokens: 0, completionTokens: 0, cachedTokens: 0 }

  const captureFrom = (chunk: string) => {
    buffer += chunk
    const events = buffer.split("\n\n")
    buffer = events.pop() ?? ""
    for (const ev of events) {
      const line = ev.split("\n").find((l) => l.startsWith("data:"))
      if (!line) continue
      const payload = line.slice(5).trim()
      if (!payload || payload === "[DONE]") continue
      try {
        const json = JSON.parse(payload) as { usage?: unknown }
        if (json.usage) usage = parseUsage(json.usage)
      } catch {
        // ignore non-JSON keepalives
      }
    }
  }

  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      const { done, value } = await reader.read()
      if (done) {
        const ms = Date.now() - startedAt
        const cost = priced ? computeCost(usage, priced.pricing) : 0
        await safeLog(db, {
          userId: user.id,
          apiKeyId: apiKey.id,
          provider: route.provider,
          model: route.providerModelId,
          promptTokens: usage.promptTokens,
          completionTokens: usage.completionTokens,
          cachedTokens: usage.cachedTokens,
          costUsd: cost,
          latencyMs: ms,
          status: providerResp.status,
          streamed: true,
        })
        controller.close()
        return
      }
      controller.enqueue(value)
      captureFrom(decoder.decode(value, { stream: true }))
    },
    cancel() {
      reader.cancel().catch(() => {})
    },
  })

  return new Response(stream, {
    status: providerResp.status,
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-cache",
      "x-atlas-provider": route.provider,
    },
  })
}

async function safeLog(db: AnyPgDb, input: Parameters<typeof insertRequestLog>[1]) {
  try {
    await insertRequestLog(db, input)
  } catch {
    // metering must never break the proxied response
  }
}
