# Model Atlas — Claude Code Instructions

## Spec-Kit Workflow (READ THIS FIRST — ALWAYS)

This project uses **GitHub Spec Kit** for all development. Before writing a single
line of code, read the relevant specs. This is non-negotiable.

### Before starting any task

1. Read `specs/TASKS.md` — find the current task (first unchecked `[ ]`)
2. Read `specs/SPECIFY.md` — understand the full project context
3. Read the feature spec if one exists — e.g. `specs/features/creator-profile/SPECIFY.md`
4. Only then begin: SPEC → TEST → IMPL → GREEN

### The spec files

| File | Purpose |
|---|---|
| `specs/SPECIFY.md` | What the project is — goals, requirements, constraints |
| `specs/PLAN.md` | How it will be built — phases, architecture, dependencies |
| `specs/TASKS.md` | Atomic task list — one task per Claude Code session |
| `specs/features/*/SPECIFY.md` | Deep spec for individual features |
| `specs/openapi.yaml` | API contract — generated from route.spec.ts files |

### When a task is done

Mark it `[x]` in `specs/TASKS.md`. Do not start the next task in the same session
unless explicitly asked — one task per session keeps context tight.

### Adding new features

Never start building a feature that doesn't have a `specs/features/*/SPECIFY.md`.
If one doesn't exist, write it first and get approval before implementing.

---

## Project Overview

**Atlas Gateway** — a BYOK (bring-your-own-keys) LLM gateway with cited cost intelligence,
and the money-making product. Customers point an OpenAI-compatible client at us, add their
own provider keys, and we proxy + meter every call: exact USD cost from cited pricing, spend
attribution, per-key budgets, and cheaper-model recommendations. Freemium SaaS (Stripe).
See specs/features/gateway/SPECIFY.md + ADR-007/008/009.

The **cited model wiki** (profiles, pricing, benchmarks, leaderboard, news) is retained as the
SEO funnel **and** the pricing engine powering the gateway's cost accuracy.
_Pivot history: OnlyFans-creator wiki → model wiki (2026-06-12) → gateway (2026-06-19).
See specs/PIVOT.md and specs/archive/._

**Stack:** Next.js 15 (App Router, React 19) · TypeScript 5.6 strict · Tailwind CSS v4 · shadcn/ui ·
Drizzle ORM · Neon Postgres · Upstash Redis · Meilisearch · Vitest · Playwright · Python workers

---

## NON-NEGOTIABLE: TDD & Spec-Driven Development

These are hard rules. Every task follows this order without exception.

### The Workflow (never skip steps)

```
1. SPEC   → Write or update the OpenAPI/Zod spec for what you are building
2. TEST   → Write failing tests that validate the spec
3. IMPL   → Write the minimum implementation to make tests pass
4. REFINE → Refactor if needed, keep tests green
```

**Red → Green → Refactor. Always.**

### What "spec first" means in practice

| What you are building | Spec artifact to write first |
|---|---|
| API route handler | OpenAPI 3.1 path entry in `specs/openapi.yaml` |
| Server Action | Zod input + output schema in `lib/schemas/` |
| React component | Storybook story OR component test with expected render |
| DB query | Drizzle schema change + migration |
| AI prompt | Prompt spec in `packages/ai-prompts/specs/` with example I/O |
| Python scraper | pytest test with fixture for expected output shape |

### Rules Claude must follow

- **Never write implementation code before a failing test exists.**
- **Never skip writing/updating the OpenAPI spec** for any new or changed endpoint.
- If asked to "just quickly add X" — still write the spec and test first. The spec is the design.
- Every PR must have: spec change (if API) + failing tests added + impl + all tests green.
- Test files live next to source: `foo.ts` → `foo.test.ts` (unit/integration), `foo.spec.ts` (E2E)
- Never mock what you can test for real (use testcontainers for DB, MSW for external HTTP).
- If a test is hard to write, the design is wrong — fix the design, not the test.

---

## Repository Structure

```
of-fandom/
├── CLAUDE.md
├── apps/
│   ├── web/                         # Next.js 15 app
│   │   ├── app/                     # App Router pages
│   │   │   ├── (public)/
│   │   │   │   ├── page.tsx                  # Homepage
│   │   │   │   ├── models/
│   │   │   │   │   ├── page.tsx              # Browse/filter by lab, status
│   │   │   │   │   └── [slug]/
│   │   │   │   │       ├── page.tsx          # Model profile
│   │   │   │   │       └── page.test.tsx
│   │   │   │   ├── leaderboard/page.tsx
│   │   │   │   ├── compare/page.tsx          # Head-to-head model compare
│   │   │   │   ├── news/page.tsx
│   │   │   │   └── search/page.tsx
│   │   │   ├── api/
│   │   │   │   ├── models/route.ts
│   │   │   │   ├── models/[slug]/route.ts
│   │   │   │   ├── leaderboard/route.ts
│   │   │   │   ├── news/route.ts
│   │   │   │   └── search/route.ts
│   │   │   └── admin/               # Internal CMS routes
│   │   ├── components/
│   │   │   ├── ui/                  # shadcn primitives
│   │   │   ├── model/               # Model-specific components
│   │   │   ├── leaderboard/
│   │   │   ├── news/
│   │   │   └── layout/
│   │   ├── lib/
│   │   │   ├── schemas/             # Zod schemas (source of truth)
│   │   │   │   ├── model.ts
│   │   │   │   ├── news.ts
│   │   │   │   └── index.ts
│   │   │   ├── db/                  # Drizzle queries
│   │   │   ├── actions/             # Server Actions
│   │   │   ├── ai/                  # Claude API calls
│   │   │   └── utils/
│   │   ├── __tests__/
│   │   │   ├── helpers/             # Test factories, fixtures
│   │   │   └── setup.ts
│   │   └── e2e/                     # Playwright tests
│   │       ├── homepage.spec.ts
│   │       ├── model-profile.spec.ts
│   │       ├── leaderboard.spec.ts
│   │       ├── compare.spec.ts
│   │       └── search.spec.ts
│   └── workers/                     # Python scraping + AI jobs
│       ├── scrapers/
│       ├── ai_pipeline/
│       └── tests/
├── packages/
│   ├── db/                          # Drizzle schema + migrations
│   │   ├── schema/
│   │   │   ├── models.ts
│   │   │   ├── pricing.ts           # pricing_snapshots
│   │   │   ├── benchmarks.ts        # benchmark_scores
│   │   │   ├── facts.ts             # model_facts
│   │   │   ├── news.ts
│   │   │   └── index.ts
│   │   ├── migrations/
│   │   └── seed/
│   ├── ui/                          # Shared design system
│   │   ├── components/
│   │   ├── tokens/
│   │   └── index.ts
│   └── ai-prompts/                  # Versioned Claude prompts
│       ├── specs/                   # Input/output contracts per prompt
│       ├── tag-news-article.md      # Tag news to models/labs + sentiment
│       └── generate-model-summary.md
├── specs/
│   └── openapi.yaml                 # Single OpenAPI 3.1 spec for all API routes
├── .claude/
│   └── settings.json
└── docs/
    ├── decisions/                   # ADRs (Architecture Decision Records)
    └── testing.md
```

---

## Tech Stack Reference

### Frontend / API
| Concern | Library | Version |
|---|---|---|
| Framework | Next.js | 15.x |
| React | React | 19.x |
| Language | TypeScript | 5.6+ strict |
| Styling | Tailwind CSS | v4 |
| Components | shadcn/ui + Radix UI | latest |
| Animations | Motion (Framer Motion v12) | latest |
| Icons | Lucide React | latest |
| Forms | React Hook Form + Zod | latest |
| Client state | TanStack Query v5 + Zustand | latest |
| Charts | Recharts | latest |
| ORM | Drizzle ORM | latest |
| Validation | Zod | 3.x |
| API spec | zod-to-openapi | latest |
| Search | Meilisearch JS client | latest |

### Testing
| Concern | Library |
|---|---|
| Unit + integration | Vitest 2.x |
| Component | @testing-library/react 16.x |
| HTTP mocking | MSW 2.x |
| E2E | Playwright 1.4x+ |
| DB (integration) | Testcontainers (postgres) |
| Test data | @faker-js/faker |
| Coverage | Vitest v8 coverage |

### Infrastructure
| Concern | Service |
|---|---|
| Hosting | Vercel |
| Database | Neon (serverless Postgres) |
| Cache | Upstash Redis |
| Search | Meilisearch on Railway |
| Object storage | Cloudflare R2 |
| Cron / job queue | Trigger.dev v3 |
| Email | Resend + React Email |
| Analytics | Plausible + PostHog |
| Error tracking | Sentry |

---

## Commands

```bash
# Development
pnpm dev                        # Start Next.js dev server (port 3000)
pnpm dev:workers                # Start Python workers dev mode

# Testing (run these constantly — TDD means tests run first)
pnpm test                       # Vitest unit + integration (watch mode)
pnpm test:run                   # Single run, CI mode
pnpm test:coverage              # Coverage report (must stay >80%)
pnpm test:e2e                   # Playwright E2E (needs dev server running)
pnpm test:e2e:ui                # Playwright UI mode

# Python workers
cd apps/workers && pytest       # Run all Python tests
cd apps/workers && pytest -v --cov  # With coverage

# Database
pnpm db:generate                # Generate Drizzle migrations from schema
pnpm db:migrate                 # Run pending migrations
pnpm db:studio                  # Drizzle Studio GUI
pnpm db:seed                    # Seed dev DB with test data

# Code quality
pnpm lint                       # Biome lint + format check
pnpm lint:fix                   # Biome auto-fix
pnpm typecheck                  # tsc --noEmit

# Spec
pnpm spec:generate              # Generate openapi.yaml from Zod schemas
pnpm spec:validate              # Validate openapi.yaml is complete + valid
```

---

## Testing Standards

### Coverage Requirements

| Layer | Minimum coverage |
|---|---|
| `lib/schemas/` | 100% (these are contracts) |
| `lib/db/` | 90% (DB queries) |
| `lib/actions/` | 90% (Server Actions) |
| `lib/ai/` | 80% |
| `components/` | 70% |
| `app/api/` routes | 90% |

Run `pnpm test:coverage` before every PR. Build fails if thresholds not met.

### Test File Conventions

```
foo.ts          → foo.test.ts      (unit tests for logic)
route.ts        → route.test.ts    (integration test for route handler)
page.tsx        → page.test.tsx    (component render test)
component.tsx   → component.test.tsx
feature/        → e2e/feature.spec.ts (Playwright)
```

### What to unit test
- All Zod schemas — valid inputs, invalid inputs, edge cases
- All utility functions — pure functions, no mocks needed
- All data transformers — model data → display shape
- AI prompt builders — given inputs, correct prompt assembled

### What to integration test
- All Drizzle queries — use testcontainers with real Postgres
- All Server Actions — spin up with test DB
- All route handlers — use `import { GET, POST } from './route'` directly

### What to E2E test (Playwright)
- Homepage renders and search works
- Model profile loads with all sections visible (spec sheet, pricing, benchmarks, lifecycle)
- Leaderboard sorts and filters
- Compare page renders a head-to-head table for two models
- Search returns results and navigates to profile
- Mobile viewports (375px, 768px) for all critical paths

### MSW Setup
External HTTP calls (Anthropic API, NewsAPI, Apify) are always mocked with MSW in tests.
Never make real network calls in unit or integration tests.
MSW handlers live in `__tests__/helpers/handlers.ts`.

### Test Data Factories
All test data is generated via Faker factories in `__tests__/helpers/factories.ts`.
Never hardcode test data inline — use factories so tests stay maintainable.

```typescript
// Example factory pattern
import { createModel, createNewsArticle } from '@/__tests__/helpers/factories'
const model = createModel({ status: 'active', contextWindow: 200000 })
```

---

## Spec-Driven Development Details

### Zod as Single Source of Truth

Zod schemas in `lib/schemas/` define the shape of all data. Everything else is derived:

```
Zod schema
  → OpenAPI spec (via zod-to-openapi)
  → TypeScript types (via z.infer)
  → Runtime validation (parse at boundaries)
  → Test factories (faker generates valid shapes)
```

### OpenAPI Spec Location

`specs/openapi.yaml` — auto-generated by `pnpm spec:generate`, committed to repo.

### The Co-located Spec Pattern (mandatory)

Every `route.ts` must have a sibling `route.spec.ts` that registers its path
with the central OpenAPI registry. `pnpm spec:validate` enforces this in CI.

```
app/api/models/
├── route.ts          ← implementation
└── route.spec.ts     ← OpenAPI path registration (auto-discovered)
```

`route.spec.ts` files are auto-discovered by `scripts/generate-openapi.ts`.
**Never manually register paths in generate-openapi.ts** — add a route.spec.ts instead.

### SDD Toolkit

| Tool | Purpose |
|---|---|
| `@asteasolutions/zod-to-openapi` | Zod → OpenAPI schema conversion |
| `pnpm spec:generate` | Auto-discovers route.spec.ts files, writes specs/openapi.yaml |
| `pnpm spec:types` | openapi-typescript → lib/api/types.generated.ts |
| `pnpm spec:validate` | swagger-parser deep validation + checks all routes have specs |
| `pnpm spec:all` | All three in sequence |
| `openapi-fetch` + types.generated.ts | Type-safe API client on the frontend |
| `@scalar/nextjs-api-reference` | Browse API at /api/docs in dev |
| `expectResponseMatchesSpec()` | Validate route test responses against spec |
| Python jsonschema | Validate AI prompt outputs against YAML specs |

### Response Validation in Tests

```typescript
import { expectResponseMatchesSpec } from "@/__tests__/helpers/spec-validator"

it("GET /api/models matches spec", async () => {
  const req = new Request("http://localhost/api/models")
  const res = await GET(req)
  await expectResponseMatchesSpec(res, "listModels", 200)
})
```

### AI Prompt Spec Testing (Python)

```python
from jsonschema import validate
# load spec from packages/ai-prompts/specs/tag-news-article.yaml
# run extractor with mocked Claude
# validate output against spec["output"]
```

### AI Prompt Specs

Every Claude prompt in `packages/ai-prompts/` has a sibling spec file in `packages/ai-prompts/specs/`:

```yaml
# specs/tag-news-article.yaml
input:
  type: object
  properties:
    title: { type: string }
    url: { type: string }
    content_snippet: { type: string }
    known_models: { type: array, description: "slug/name/lab triples for context" }
output:
  type: object
  properties:
    model_slugs: { type: array, items: { type: string } }
    sentiment: { enum: [positive, neutral, negative] }
    confidence: { type: number, minimum: 0, maximum: 1 }
```

Python tests validate that real Claude responses conform to the output spec.

---

## Database Schema Principles

- Every table has `id` (uuid), `created_at`, `updated_at`
- Every fact-bearing row carries a source: `source_url` on pricing/benchmark/fact rows;
  `announcement_url` + `docs_url` on models — nothing unattributed
- Soft deletes via `deleted_at` — never hard delete model data
- Migrations are append-only — never edit an existing migration file
- Seed data covers: ~12 models, pricing + benchmarks per model, 5 news articles,
  facts (enough to run full E2E)

---

## API Design Rules

- REST conventions: `GET /api/models`, `GET /api/models/:slug`, `POST /api/suggest`
- All responses wrapped: `{ data: T, meta?: PaginationMeta, error?: string }`
- Pagination: cursor-based, never offset (for SEO + performance)
- Rate limiting on all public endpoints via Upstash Ratelimit
- Cache headers: public pages 60s, leaderboard 300s, profile 3600s (ISR handles invalidation)

---

## Component Development Rules

1. Write the component test first (what it should render, interactions)
2. Build to pass the test
3. Add to Storybook (Phase 2) once stable
4. No component over 200 lines — extract sub-components

---

## Git Conventions

- Branch: `feat/`, `fix/`, `test/`, `spec/`, `chore/`
- Commit message: `type(scope): description` — e.g. `feat(model): add pricing table`
- Every commit must have green tests (enforced by pre-commit hook)
- PR checklist: spec updated · tests written first · coverage maintained · types clean

---

## Environment Variables

```bash
# Database
DATABASE_URL=                   # Neon connection string
DATABASE_URL_TEST=              # Test DB (separate Neon branch or local)

# Cache
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=

# Search
MEILISEARCH_HOST=
MEILISEARCH_API_KEY=

# AI
ANTHROPIC_API_KEY=

# News
NEWS_API_KEY=

# Scraping
APIFY_API_TOKEN=

# Email
RESEND_API_KEY=

# Analytics
NEXT_PUBLIC_PLAUSIBLE_DOMAIN=
POSTHOG_API_KEY=

# Storage
CLOUDFLARE_R2_ACCESS_KEY=
CLOUDFLARE_R2_SECRET_KEY=
CLOUDFLARE_R2_BUCKET=
```

---

## Design System Quick Reference

"Cold Swiss utility" — pure white, near-black ink, hairline + heavy black rules,
one signal-red accent, mono numerals. Light is the only mode.

```css
/* Core tokens (apps/web/app/globals.css @theme) */
--color-paper:       #FFFFFF
--color-paper-sunken:#F2F2F2
--color-ink:         #0A0A0A
--color-ink-muted:   #555555
--color-accent:      #C8102E   /* links, [src] citation marks — Swiss signal red */
--color-rule:        #E5E5E5   /* hairlines */
--color-rule-strong: #0A0A0A   /* 2px section bars */
--color-active / --color-deprecated / --color-retired  /* lifecycle */

/* Typography */
--font-display: 'Archivo', sans-serif      /* wide+heavy via .font-display */
--font-body:    'Geist', system-ui
--font-mono:    'Geist Mono', monospace    /* prices, token counts, model ids */
```

Signature element: every sourced fact carries a `CiteLink` ([src] superscript).
Mobile-first responsive. Breakpoints: sm 640 · md 768 · lg 1024 · xl 1280 · 2xl 1536.

---

## Editorial Standards

- Every price, benchmark score, date, and spec figure must cite a source URL —
  never publish an unsourced number. Official lab pages/announcements preferred.
- Benchmark scores always carry `self_reported` — lab's own number vs. independent
- We never run benchmarks ourselves; we report published numbers with provenance
- No "estimated" numbers, ever. Unknown = absent.
- AI-drafted model summaries require human review before `summary_status: 'approved'`
- `robots.txt` must allow indexing but block `/admin`

---

## Key Decisions Log

See `docs/decisions/` for Architecture Decision Records (ADRs).

| # | Decision |
|---|---|
| ADR-001 | Next.js App Router over Pages Router — RSC + Server Actions for SEO + DX |
| ADR-002 | Drizzle over Prisma — lighter, SQL-close, better for complex queries |
| ADR-003 | Zod as spec source of truth — eliminates schema drift |
| ADR-004 | Testcontainers over mocked DB — real Postgres catches real bugs |
| ADR-005 | No Go for now — ship with Next.js full-stack, add Go if perf warrants |
| ADR-006 | Trigger.dev over raw cron — retries, observability, job history |
