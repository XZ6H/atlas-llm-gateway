# Deploying Atlas Gateway

The app is a single Next.js deployment (Vercel) + Postgres (Neon) + Stripe. The wiki and
the gateway share one deploy. Below is the launch checklist; everything needs your accounts.

## 1. Database (Neon)

```sh
neonctl auth                      # browser login
neonctl projects create --name atlas-gateway
# copy the pooled connection string → DATABASE_URL
```

Run migrations + seed the cited model/pricing data (the gateway's cost engine reads it):

```sh
cd packages/db
DATABASE_URL="postgres://…neon…" pnpm exec drizzle-kit migrate
DATABASE_URL="postgres://…neon…" npx tsx seed/index.ts
```

## 2. Secrets

Generate the BYOK encryption master key (32 bytes, base64) — **store it; losing it makes
stored provider keys unrecoverable** (ADR-009):

```sh
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

## 3. Stripe

```sh
# In the Stripe dashboard (test mode first):
#  - Create a Product "Atlas Pro" with a $29/mo recurring Price → STRIPE_PRO_PRICE_ID
#  - Developers → API keys → STRIPE_SECRET_KEY
#  - Webhooks → add endpoint https://<your-domain>/api/billing/webhook
#       events: checkout.session.completed, customer.subscription.updated,
#               customer.subscription.deleted, invoice.payment_failed
#    → STRIPE_WEBHOOK_SECRET
```

## 4. Vercel

```sh
vercel login
vercel link            # root: this repo; Next app lives in apps/web (monorepo)
# Set env vars (Production + Preview):
vercel env add DATABASE_URL
vercel env add ENCRYPTION_KEY
vercel env add NEXT_PUBLIC_APP_URL          # https://<your-domain>  (must be https for secure cookies)
vercel env add STRIPE_SECRET_KEY
vercel env add STRIPE_PRO_PRICE_ID
vercel env add STRIPE_WEBHOOK_SECRET
vercel env add ADMIN_PASSWORD               # wiki CMS
vercel env add ADMIN_SESSION_SECRET         # 32+ chars
vercel --prod
```

**Monorepo note:** set the Vercel project's Root Directory to `apps/web`, or configure the
build to run from the workspace root with `pnpm --filter web build`.

## 5. Post-deploy verification

- `GET /` renders the gateway landing; `/pricing`, `/login`, `/signup` load.
- Sign up → dashboard. Add a provider key on `/providers`, create an Atlas key on `/keys`.
- Smoke-test the gateway:
  ```sh
  curl https://<domain>/api/v1/chat/completions \
    -H "Authorization: Bearer atlas_sk_…" -H "content-type: application/json" \
    -d '{"model":"openai/gpt-5.5","messages":[{"role":"user","content":"hi"}]}'
  ```
  Then confirm a row on `/usage` with a non-zero cost.
- Upgrade to Pro via the dashboard button; complete Stripe test checkout; confirm the
  webhook flips the plan (dashboard shows "pro", Pro features unlock).
- Vercel Web Analytics begins reporting visitors/countries/pages automatically.

## 6. Optional (later)

- Trigger.dev cloud for the daily news-ingest cron (wiki freshness): `NEWS_API_KEY`,
  `ANTHROPIC_API_KEY`.
- Search Console: submit `https://<domain>/sitemap.xml` for the wiki SEO funnel.
- Upstash Redis (`UPSTASH_REDIS_REST_URL`/`TOKEN`) to enable public-API rate limiting.
