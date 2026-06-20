# Testing Guide

## Philosophy

**TDD is non-negotiable.** Tests are written before implementation. If you find yourself
writing implementation first, stop, delete it, and write the test first.

## Test Layers

### Unit Tests (`*.test.ts`)
- Pure functions, Zod schemas, data transformers, prompt builders
- No I/O, no network, no DB
- Run in milliseconds
- `pnpm test:run`

### Integration Tests (`*.test.ts` with testcontainers/MSW)
- DB queries: use `createTestDb()` from `__tests__/helpers/db.ts` — real Postgres
- Route handlers: import `{ GET, POST }` directly, call with `new Request(...)`
- External HTTP: always mocked via MSW (handlers in `__tests__/helpers/handlers.ts`)
- Run in seconds

### E2E Tests (`*.spec.ts`)
- Playwright tests against running dev server
- Tests the full stack — browser → Next.js → DB
- `pnpm test:e2e`
- Run on CI on push to main (too slow for every commit)

## Coverage Requirements

| Layer | Minimum |
|---|---|
| `lib/schemas/` | **100%** — these are contracts |
| `lib/db/` | 90% |
| `lib/actions/` | 90% |
| `app/api/` routes | 90% |
| `lib/ai/` | 80% |
| `components/` | 70% |

`pnpm test:coverage` enforces these. Build fails if thresholds not met.

## DB Integration Tests

```typescript
import { createTestDb } from "@/__tests__/helpers/db"

describe("creators queries", () => {
  let db: TestDb
  let teardown: () => Promise<void>

  beforeAll(async () => {
    ({ db, teardown } = await createTestDb())
  })
  afterAll(() => teardown())

  it("inserts and retrieves a creator", async () => {
    // test with real Postgres — no mocks
  })
})
```

## MSW — Mocking External HTTP

All external APIs (Anthropic, NewsAPI, Apify) are mocked via MSW.
Default handlers live in `__tests__/helpers/handlers.ts`.

Override for specific tests:
```typescript
import { server } from "@/__tests__/helpers/handlers"
import { http, HttpResponse } from "msw"

it("handles Anthropic error", () => {
  server.use(
    http.post("https://api.anthropic.com/v1/messages", () =>
      HttpResponse.json({ error: "overloaded" }, { status: 529 })
    )
  )
  // test error handling
})
```

## Python Workers

```bash
cd apps/workers
uv run pytest                    # all tests
uv run pytest -v --cov           # with coverage
uv run pytest tests/test_extract_facts.py  # single file
```

All external HTTP in Python tests uses `respx` (httpx mock).
All AI calls use the `mock_anthropic` fixture from `conftest.py`.

## Running Everything

```bash
pnpm test:run          # unit + integration (CI mode)
pnpm test:coverage     # with coverage report
pnpm test:e2e          # Playwright (needs dev server)
cd apps/workers && uv run pytest  # Python
```
