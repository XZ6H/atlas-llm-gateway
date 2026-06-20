# ADR-010: Async-observability default posture (+ open core)

**Status:** Accepted (2026-06-20)
**Supersedes the default-integration choice in** specs/features/gateway/SPECIFY.md / ADR-007.

## Context

A gateway that proxies traffic sits **in the customer's production request path**. For a new,
solo-built product with no company, SLA, or on-call, that is a near-fatal trust barrier:
nobody should route prod LLM calls through an unknown single point of failure. The proxy is
also commoditized (LiteLLM, Helicone, Portkey), so "inline proxy" is both undifferentiated
and the highest-trust-bar posture — the worst combination.

## Decision

1. **Default integration is async logging, off the critical path.** The customer's app calls
   the provider directly with their own key; an SDK/snippet fires usage events to
   `POST /api/v1/logs` fire-and-forget. If Atlas is down, the customer's app is unaffected —
   they lose log lines, nothing else. We sell a **dashboard, not a dependency**.
2. **The proxy (`/api/v1/chat/completions`) becomes opt-in**, for users who specifically want
   real-time enforcement (hard budget/spend caps). It keeps all its behavior; it is no longer
   the headline path.
3. **The core is open source (MIT)** so trust comes from readable, self-hostable code rather
   than a logo — the proven answer ("what if you disappear?") in this category (LiteLLM).
   Monetization remains the hosted dashboard + Pro features.
4. **ICP is indie devs / small teams** who adopt async SDKs and self-hosted tools from solo
   makers. Enterprises (who require backing/SLA) are explicitly not the launch target.

## Consequences / tradeoffs

- **Async can observe + alert on spend, but cannot hard-enforce a budget mid-request** (the
  call already happened). Budget enforcement is now a *proxy-mode* feature; async mode gets
  alerts + key disable after threshold. Honest tradeoff: trust ↔ enforcement.
- Cost is still computed server-side from cited pricing (our differentiator), from the tokens
  the client reports — identical engine to the proxy path.
- Open-sourcing the core means the proxy/ingest/cost logic is copyable; the moat stays
  distribution (the wiki funnel) + the cited-pricing data + the hosted experience, never the code.
- Two integration modes to document and keep consistent.
