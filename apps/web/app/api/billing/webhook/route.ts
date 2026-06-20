import { getStripe } from "@/lib/billing/stripe"
import { type StripeEventLike, handleStripeEvent } from "@/lib/billing/webhook"
import { getDb } from "@of-fandom/db"
import type { AnyPgDb } from "@of-fandom/db"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET
  if (!secret) return new Response("Webhook not configured", { status: 503 })

  const sig = req.headers.get("stripe-signature")
  if (!sig) return new Response("Missing signature", { status: 400 })

  const raw = await req.text()
  let event: StripeEventLike
  try {
    // verifies the signature; throws on tamper/replay
    event = (await getStripe().webhooks.constructEventAsync(
      raw,
      sig,
      secret,
    )) as unknown as StripeEventLike
  } catch (e) {
    return new Response(`Signature verification failed: ${(e as Error).message}`, { status: 400 })
  }

  const db = getDb() as unknown as AnyPgDb
  const outcome = await handleStripeEvent(db, event)
  return Response.json({ received: true, outcome })
}
