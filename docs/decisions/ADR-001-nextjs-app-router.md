# ADR-001: Next.js App Router over Pages Router

**Status:** Accepted  
**Date:** 2026-05-21

## Context

Choosing the Next.js rendering strategy for a SEO-critical wiki site with both
static and dynamic content.

## Decision

Use Next.js 15 App Router with React Server Components and Partial Pre-rendering (PPR).

## Consequences

**Good:**
- RSC eliminates client-side data fetching boilerplate for static content
- PPR allows static shells with dynamic islands (e.g. live follower counts)
- Server Actions replace REST endpoints for mutations — less surface area
- `typedRoutes` experimental flag gives compile-time route safety

**Bad:**
- RSC mental model adds complexity for new contributors
- Some libraries not yet RSC-compatible (check before adding)
- PPR is still experimental — monitor stability

## Alternatives rejected

- **Pages Router:** Mature but no RSC, no PPR, worse DX for new projects
- **Remix:** Strong, but Vercel deployment story and Next.js ecosystem wins
