# ADR-003: Zod as Single Source of Truth for All Schemas

**Status:** Accepted  
**Date:** 2026-05-21

## Context

Without a single schema source, types drift: DB schema diverges from API response,
API response diverges from frontend types, tests use stale shapes.

## Decision

Zod schemas in `apps/web/lib/schemas/` are the canonical definition of all data shapes.
Everything else is derived:

```
Zod schema
  → TypeScript types (z.infer<>)
  → OpenAPI 3.1 spec (via zod-to-openapi + pnpm spec:generate)
  → Runtime validation (parse at all system boundaries)
  → Test factories (Faker generates valid shapes matching the schema)
```

Drizzle schema in `packages/db/schema/` is the DB layer — it mirrors Zod but is
owned separately because DB types carry Drizzle-specific concerns (nullable columns,
relations, enums). A future lint rule will flag divergence.

## Consequences

**Good:**
- One change propagates everywhere
- OpenAPI spec is never hand-written — it cannot go stale
- Validation failures are caught at the boundary, not deep in the stack

**Bad:**
- `zod-to-openapi` requires `.openapi()` decorator calls on each schema
- Must run `pnpm spec:generate` after every schema change (enforced in CI)

## Alternatives rejected

- **Hand-written OpenAPI first:** Spec drift inevitable without enforcement tooling
- **TypeScript interfaces only:** No runtime validation, no spec generation
- **Prisma as source of truth:** Couples DB shape to API shape — bad for versioning
