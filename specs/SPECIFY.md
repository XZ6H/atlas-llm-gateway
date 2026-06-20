# SPECIFY — Model Atlas (working title)

_The cited wiki for AI models. IMDb for LLMs: structured, sourced, current._
_Pivoted from the of-fandom creator wiki on 2026-06-12 — see specs/PIVOT.md for the
rationale and specs/archive/of-fandom/ for the previous domain._

## What this is

A public wiki where every notable AI model (LLMs first; image/audio/video later) has a
structured, fully-cited profile:

- **Spec sheet** — lab, family, API model id, release date, context window, max output,
  knowledge cutoff, modalities, license (proprietary / open-weights). Cited.
- **Pricing** — current input/output $/Mtok (+ cached-input where offered), stored as
  dated snapshots so history accumulates as a byproduct. Cited from official pages.
- **Benchmarks** — *published* scores (SWE-bench Verified, GPQA Diamond, MMLU-Pro, …)
  with source + self-reported flag. We never run benchmarks ourselves.
- **Lifecycle** — status (active / deprecated / retired), deprecation + retirement dates,
  recommended migration target. The deprecation tracker is a first-class feature.
- **News** — daily automated ingest, Claude-tagged to models/labs (existing pipeline).
- **Compare pages** — `/compare?a=claude-opus-4-8&b=gpt-5` style head-to-head spec/price/
  benchmark tables. The highest-intent SEO surface.
- **Leaderboard** — sortable by price, context window, benchmark scores.

### Demand thesis (priority order)
1. Current-state queries: "{model} pricing", "{model} context window"
2. Comparison queries: "{model A} vs {model B}"
3. Deprecation/migration queries: "{model} sunset date", "{model} replacement"

History (pricing over time) is retained as chart/citation content, not a traffic pillar.

## Non-negotiable editorial standards

- **Every fact cites a source URL** — pricing, benchmarks, dates, context windows.
  Official lab pages/announcements strongly preferred; reputable secondary otherwise.
- Benchmark scores always carry `self_reported` (lab's own number vs. independent).
- No fabricated or "estimated" numbers, ever. Unknown = absent.
- AI-drafted profile summaries require human review before `status: approved`.

## Entities (target schema)

### models
| column | type | notes |
|---|---|---|
| id / created_at / updated_at / deleted_at | std | house rules |
| slug | text unique | `claude-opus-4-8` |
| name | text | "Claude Opus 4.8" |
| api_model_id | text | `claude-opus-4-8` — exact API string |
| lab | text | Anthropic, OpenAI, Google DeepMind, Meta, Mistral, DeepSeek, xAI |
| family | text | Claude, GPT, Gemini, Llama, … |
| status | enum | active · deprecated · retired |
| release_date | date | |
| knowledge_cutoff | text | "Jan 2026" (labs publish coarse values) |
| context_window | int | tokens |
| max_output | int | tokens, nullable |
| modalities_in / modalities_out | text[] | text, image, audio, video |
| license | enum | proprietary · open_weights |
| summary | text | editorial profile, human-reviewed |
| summary_status | enum | ai_draft · approved |
| announcement_url | text | cites release_date + summary claims |
| docs_url | text | cites spec-sheet facts (context, output, cutoff) |
| deprecation_date / retirement_date | date null | lifecycle |
| migration_target_slug | text null | "use this instead" |

### pricing_snapshots
`model_id FK · input_per_mtok numeric · output_per_mtok numeric ·
cached_input_per_mtok numeric null · effective_date date · source_url text`
Current price = latest `effective_date` per model. Append-only.

### benchmark_scores
`model_id FK · benchmark text ("SWE-bench Verified") · score numeric · max_score numeric
default 100 · self_reported bool · source_url text`

### model_facts  _(was trivia)_
`model_id FK · fact text · category enum(changelog · capability · trivia) · source_url`

### news_articles
Unchanged shape; `creator_id` → `model_id`. Tagger retuned to models/labs (P-5).

Dropped from old domain: `socials`, `earnings` (superseded by pricing_snapshots).

## Routes (target)

| route | purpose |
|---|---|
| `/` | homepage: latest models, recent price changes, news |
| `/models` | browse/filter by lab, status, license |
| `/models/[slug]` | profile: spec sheet, pricing, benchmarks, lifecycle, news, facts |
| `/compare` | head-to-head model comparison |
| `/leaderboard` | sortable rankings |
| `/news` | tagged news feed |
| `/search` | FTS over models + news |
| `/api/*` | mirrors old creator API shapes, renamed; OpenAPI-specced |

Dropped: `/trivia` quiz, `/category` (lab filter on /models covers it).

## Constraints carried over (unchanged)

Stack, TDD/SDD workflow, coverage thresholds, testcontainers/MSW rules, cursor
pagination, response envelope, append-only migrations, soft deletes — all per CLAUDE.md.

## Success criteria for v1

- ~12 flagship models seeded, every fact cited, profiles human-reviewed
- Full test suite green; spec:validate green
- Deployed (Neon + Vercel) with Search Console verified
- Decision gate: 4–8 weeks of impression data before scaling content
