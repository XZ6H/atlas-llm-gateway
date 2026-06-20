# ADR-008: Stripe for billing

**Status:** Accepted (2026-06-19)

## Decision

Use Stripe for all billing: Checkout (plan purchase), Customer Portal (manage/cancel),
and webhooks (provision/deprovision on subscription lifecycle). Flat Pro subscription for
v1. Reserve the Stripe Meters API for future per-request metered overage.

## Why

- Don't build billing — PCI, dunning, proration, tax, invoices are solved and risky to DIY.
- Stripe Meters API (GA) is the documented path for later usage-based overage; starting
  flat keeps v1 simple and the revenue mechanism unambiguous and testable.
- Checkout + Portal are hosted, so we don't build or store card UI.

## How

- Plans defined in code mapped to Stripe Price IDs (env). `users.plan` + `subscriptions`
  is the source of truth, kept in sync **only** via webhooks (never trust the client).
- Webhook signature verified with `STRIPE_WEBHOOK_SECRET`. Handle
  `checkout.session.completed`, `customer.subscription.updated`/`deleted`,
  `invoice.payment_failed`. Idempotent on Stripe event id.
- Tests mock Stripe (no live calls); webhook handler tested with signed fixtures.
