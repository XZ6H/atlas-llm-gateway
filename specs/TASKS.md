# TASKS — Model Atlas pivot

_One task per session where possible. SPEC → TEST → IMPL → GREEN, always._
_Old-domain task history: specs/archive/of-fandom/TASKS.md_

## Phase P: Pivot execution

- [x] P-0 git init + pre-pivot snapshot commit
- [x] P-1 Rewrite SPECIFY.md / TASKS.md for new domain; archive old specs; update CLAUDE.md
- [x] P-2 Schema migration: `models`, `pricing_snapshots`, `benchmark_scores`,
      `model_facts`, retarget `news_articles`; Zod schemas; lib/db helpers; factories;
      OpenAPI regenerated; full suite green
- [x] P-3 Seed ~12 flagship models (Anthropic, OpenAI, Google, Meta, Mistral, DeepSeek,
      xAI) — pricing, specs, benchmarks, lifecycle, all cited from official sources
- [x] P-4 UI pivot + full redesign: modern technical LLM-wiki aesthetic (light default),
      /models routes, profile spec-sheet/pricing/benchmark/lifecycle sections, compare,
      leaderboard; component tests first
- [x] P-5 Retune tag-news-article prompt + spec YAML to models/labs; ingest queries by
      model/family/lab names
- [x] P-6 E2E pass: update Playwright specs to new routes/content; mobile viewports

## Phase Q: Launch

- [ ] Q-1 Provision Neon prod DB; run migrations + seed
- [ ] Q-2 Deploy to Vercel; env vars; ISR cache headers
- [ ] Q-3 robots.txt + sitemap; Search Console verification; submit sitemap
- [ ] Q-4 Set up Trigger.dev cloud for daily-news-ingest with real keys
- [ ] Q-5 Decision gate (4–8 weeks): review impressions → scale to 25+ models or stop

## Backlog (post-validation only)

- [ ] B-1 Models 13–25 (second tier: Qwen, Cohere, Amazon Nova, …)
- [ ] B-2 Pricing-history charts on profile pages
- [ ] B-3 Availability table (Bedrock / Vertex / OpenRouter) — revives old `socials` idea
- [ ] B-4 Multi-model news tagging (join table; drops single-FK limitation)
- [ ] B-5 API changelog ingest (lab RSS/blog scrape via retained Python workers)
- [ ] B-6 Research published benchmark scores (SWE-bench Verified, GPQA, Terminal-Bench) with
      verifiable citations for seeded models — none met citation standard at P-3 seeding

## Phase G: Atlas Gateway (money-making pivot — see specs/features/gateway/SPECIFY.md)

- [x] G-1 Spec + ADRs (007 thin-TS-proxy, 008 Stripe, 009 BYOK encryption)
- [x] G-2 Schema: users, user_sessions, provider_credentials, atlas_api_keys, request_logs, subscriptions (migration 0007)
- [x] G-3 Crypto (AES-GCM) + provider-credential & Atlas-API-key management
- [x] G-4 Cost engine from cited pricing_snapshots + cheaper-model recommendation
- [x] G-5 Gateway proxy POST /api/v1/chat/completions (auth, route, forward, log, budget; stream + non-stream)
- [x] G-6 User accounts + dashboard (spend charts, logs, key mgmt, budgets, recs)
- [x] G-7 Stripe billing (Checkout, Portal, webhooks) + plan gating
- [x] G-8 Funnel: landing, /pricing, wiki CTAs, quickstart docs
- [x] G-9 Full green + prod build + deploy prep (Neon/Vercel/Stripe creds handoff)
