# ADR-007: Thin TypeScript proxy on the OpenAI-compatible standard (not LiteLLM)

**Status:** Accepted (2026-06-19)
**Context:** Atlas Gateway must proxy chat-completion traffic to many providers.

## Decision

Build the data-plane as a thin TypeScript route in the existing Next.js app that speaks
the OpenAI Chat Completions schema and forwards to each provider's **OpenAI-compatible**
base URL. Do **not** embed LiteLLM or run a separate Python proxy for v1.

## Why

- **Reuse the standard, not adapters.** Anthropic (`api.anthropic.com/v1/`), Google
  (`generativelanguage.googleapis.com/v1beta/openai/`), Groq, OpenRouter, OpenAI, etc. all
  expose OpenAI-compatible `/v1/chat/completions`. Forwarding to those is leveraging an
  industry-standard surface — not reinventing per-provider normalization (which is the
  genuinely hard part of LiteLLM, and the part we'd be duplicating).
- **Single stack / single deploy.** One Vercel app + Neon. No second runtime, no Python
  container, no cross-service auth or log shipping. Lower ops + faster to ship/validate.
- **Fully testable in our harness.** Provider calls mock cleanly with MSW; the route is
  exercised with testcontainers Postgres like every other route.

## Consequences / trade-offs

- We support the OpenAI-compatible surface only in v1 (chat completions). Providers without
  an OpenAI-compat endpoint, or features only on native APIs (e.g. Anthropic-specific
  thinking params), aren't first-class until added.
- Provider breadth is bounded by who offers OpenAI-compat. **Scale-out path:** if breadth
  becomes the bottleneck, run LiteLLM proxy as the data-plane and keep our app as the
  control-plane/dashboard/billing over its spend DB. Revisit then.
