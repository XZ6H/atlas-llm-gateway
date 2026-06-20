# Feature Spec: Atlas Gateway

_The money-making pivot. Researched + decided 2026-06-19. Supersedes the content-only
positioning in specs/SPECIFY.md — the wiki is retained as funnel + pricing engine._

## What this is

**A BYOK (bring-your-own-keys) LLM gateway with cited cost intelligence.**

A developer points their app's OpenAI client at Atlas (`base_url` + an Atlas key),
adds their own provider API keys once, and every call is proxied to the real provider
and **metered**: exact USD cost computed from Atlas's cited pricing data, attributed by
model / key / day, with budgets, spend caps, and cheaper-model recommendations.

We never touch provider money — the customer's own keys call the providers, the customer
is billed by the providers directly. **We are the metering / governance / optimization
layer, monetized as SaaS** — not a reseller. This sidesteps the payments/fraud/margin
problem that makes a true router a fintech business.

### Why this product (research-backed)
- **Proven category, people pay.** Helicone Pro $79/mo, Team $799/mo; Portkey $49/mo;
  LiteLLM enterprise $250/mo–$30k/yr. Open-core is the universal license model here.
- **Growing market.** Enterprise GenAI spend tripled to $37B in 2025; 98% of FinOps
  teams now manage AI cost. Token-level cost attribution + budgets + spend caps is
  exactly what teams pay for.
- **Our wedge.** Atlas already maintains **cited, current per-model pricing**. That makes
  our cost attribution the most accurate and our cheaper-model recommendations
  trustworthy and sourced — a thing incumbents bolt on with stale hardcoded tables.
  The wiki is the SEO top-of-funnel *and* the pricing engine for the gateway.
- **Opening.** Helicone (the closest analog) is reported to be in maintenance mode.

## Integration modes (posture — see ADR-010)

Trust-first: a no-backing infra product can't be a single point of failure in someone's
prod path. So there are two modes, async is the default:

| Mode | Path | Endpoint | Cost | Enforcement | Trust bar |
|---|---|---|---|---|---|
| **Async (default)** | off critical path — app calls provider directly, fires logs to us | `POST /api/v1/logs` | computed from cited pricing on reported tokens | observe + alert only | low (we can't break the app) |
| **Proxy (opt-in)** | inline — we forward to the provider | `POST /api/v1/chat/completions` | computed inline | hard budgets/spend caps | higher (we're in the path) |

Core is **open source (MIT)** so trust comes from self-hostable code, not a logo. ICP:
indie devs / small teams. Both modes share auth, the cost engine, and `request_logs`.

## Architecture (decisions — see ADRs)

```
 Developer app ──(OpenAI client, base_url=atlas, Authorization: Bearer atlas_sk_…)──┐
                                                                                     ▼
                                            ┌──────────────────────────────────────────┐
                                            │ POST /api/v1/chat/completions (Next.js)    │
                                            │ 1. auth Atlas key  → user                  │
                                            │ 2. resolve provider from model id          │
                                            │ 3. budget check (per key / plan quota)     │
                                            │ 4. decrypt user's provider key (AES-GCM)   │
                                            │ 5. forward to provider OpenAI-compat URL    │──▶ OpenAI / Anthropic
                                            │ 6. stream/return response                  │    / Google / Groq / …
                                            │ 7. log: model, tokens, cost, latency, status│
                                            └──────────────────────────────────────────┘
                                                                                     │
   Dashboard (spend charts, logs, keys, budgets, recs)  ◀── request_logs + pricing ──┘
   Billing (Stripe Checkout/Portal/webhooks)            ◀── subscriptions
```

- **ADR-007 — Thin TS proxy on the OpenAI-compatible standard, not LiteLLM.** Anthropic,
  Google, Groq, OpenRouter, etc. all expose OpenAI-compatible `/v1/chat/completions`.
  We forward to each provider's OpenAI-compat base URL — leaning on the industry standard
  instead of reinventing per-provider adapters or running a second (Python) runtime.
  Single stack, single deploy, fully testable with MSW. LiteLLM is the documented
  scale-out path if provider breadth becomes the bottleneck.
- **ADR-008 — Stripe for billing.** Checkout + Customer Portal + webhooks; Meters API
  reserved for future per-request overage. Don't build billing.
- **ADR-009 — BYOK encryption.** Provider keys encrypted at rest with AES-256-GCM under
  a server master key (`ENCRYPTION_KEY`); never returned to the client after save
  (only last-4 shown). Atlas API keys stored as SHA-256 hashes, shown once at creation.

## Entities (schema — migration 0007)

| table | purpose |
|---|---|
| `users` | email, password_hash (scrypt), stripe_customer_id, plan, created_at |
| `user_sessions` | opaque session token (hashed), user_id, expires_at |
| `provider_credentials` | user_id, provider, ciphertext + iv + auth tag, last4, label |
| `atlas_api_keys` | user_id, key_hash (sha256), prefix, last4, label, budget_usd_monthly, revoked_at, last_used_at |
| `request_logs` | user_id, atlas_key_id, provider, model, prompt/completion/cached tokens, cost_usd, latency_ms, status, created_at |
| `subscriptions` | user_id, stripe_subscription_id, plan, status, current_period_end |

Reuses existing `models` + `pricing_snapshots` for cost computation. Soft-delete +
`created_at`/`updated_at` per house rules where applicable.

## Plans & monetization

| | Free | Pro ($29/mo) | (later) Team |
|---|---|---|---|
| Logged requests / mo | 10,000 | unlimited | unlimited |
| Log retention | 7 days | 30 days | 90 days |
| Atlas keys | 1 | 10 | unlimited |
| Per-key budgets / spend caps | — | ✓ | ✓ |
| Cheaper-model recommendations | — | ✓ | ✓ |
| Seats / SSO / audit | — | — | ✓ (custom) |

Revenue mechanism for v1: **flat Pro subscription via Stripe Checkout** (simplest reliable
recurring revenue, fully testable). Metered overage and Team/enterprise come later.

## API surface

| route | purpose |
|---|---|
| `POST /api/v1/chat/completions` | OpenAI-compatible gateway (the product) |
| `GET /api/v1/models` | list models the user can route to (OpenAI-compatible) |
| `POST /api/account/*` | signup, login, logout (server actions where possible) |
| `*/api/keys`, `*/api/credentials` | manage Atlas keys + provider keys |
| `GET /api/usage` | dashboard spend/series/logs |
| `POST /api/billing/checkout`, `/portal`, `/webhook` | Stripe |

## Acceptance criteria (v1 "complete")

- [ ] An OpenAI SDK pointed at Atlas with an Atlas key + a stored provider key completes a
      chat (non-stream + stream), and a `request_log` row appears with correct cost.
- [ ] Cost equals tokens × cited pricing for that model; cheaper-model rec is correct.
- [ ] Per-key monthly budget rejects calls over cap (402) and free-plan quota enforced (429).
- [ ] Provider keys are encrypted at rest; only last4 ever leaves the server.
- [ ] Signup/login works; dashboard shows spend series, by-model, by-key, and request log.
- [ ] Stripe Checkout upgrades a user to Pro; webhook flips plan; Pro features unlock;
      Customer Portal manages/cancels.
- [ ] Wiki retained as funnel; landing + /pricing + CTAs convert to signup.
- [ ] Full vitest + e2e green, tsc clean, biome clean, prod build succeeds.

## Out of scope (v1)
Non-chat endpoints (embeddings/images/responses), prompt caching passthrough nuances,
team seats/SSO/audit, metered overage billing, self-host distribution, MCP, multi-region.
