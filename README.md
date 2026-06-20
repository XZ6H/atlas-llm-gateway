# Atlas Gateway

**Open-source LLM cost observability — off your critical path.**

Atlas tells you exactly what your LLM calls cost, by model and by key, priced from
continuously **cited** provider pricing (not a stale hardcoded table). Two ways to use it:

- **Async logging (default).** Your app calls the provider directly with your own key; you
  fire a fire-and-forget log to Atlas. We are **never in your request path** — if Atlas is
  down, your app is unaffected. You get spend dashboards, by-model attribution, and
  cheaper-model alerts.
- **Proxy (opt-in).** Route through `POST /api/v1/chat/completions` (OpenAI-compatible) when
  you want **hard** budget/spend-cap enforcement in real time.

The core is **MIT-licensed and self-hostable** — trust the code, not a logo. A hosted version
with a managed dashboard and Pro features funds development.

> Why this exists and how the pieces fit: `specs/features/gateway/SPECIFY.md`,
> architecture decisions in `docs/decisions/ADR-007…010`, deploy steps in `docs/DEPLOY.md`.

## Quickstart (async)

```python
# 1. Your normal provider call — unchanged, your key, direct to the provider
resp = openai.chat.completions.create(model="gpt-5.5", messages=…)

# 2. Tell Atlas (off the critical path)
requests.post("https://<your-atlas>/api/v1/logs",
    headers={"Authorization": "Bearer atlas_sk_…"},
    json={"model": "gpt-5.5",
          "promptTokens": resp.usage.prompt_tokens,
          "completionTokens": resp.usage.completion_tokens})
```

## Stack

Next.js 15 (App Router) · TypeScript · Drizzle/Postgres (Neon) · Stripe · Vitest + Playwright.
The cited model wiki (model profiles, pricing, benchmarks, leaderboard, news) doubles as the
SEO funnel and the pricing engine. See `CLAUDE.md` for the full workflow + repo map.

## Develop

```sh
pnpm install
pnpm --filter web dev          # app on :3000
pnpm --filter web test:run     # unit + integration (testcontainers)
pnpm --filter web test:e2e     # Playwright
```

MIT licensed — see `LICENSE`.
