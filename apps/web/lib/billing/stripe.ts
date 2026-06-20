import Stripe from "stripe"

/** Lazily construct the Stripe client so the app boots without billing configured. */
let _stripe: Stripe | null = null
export function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set")
  if (!_stripe) _stripe = new Stripe(key)
  return _stripe
}

export function isBillingConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PRO_PRICE_ID)
}

export function proPriceId(): string {
  const id = process.env.STRIPE_PRO_PRICE_ID
  if (!id) throw new Error("STRIPE_PRO_PRICE_ID is not set")
  return id
}

function appUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
}

/** Create a Checkout Session for the Pro plan, tying it to our user via client_reference_id. */
export async function createProCheckout(args: {
  userId: string
  email: string
  stripeCustomerId: string | null
}): Promise<string> {
  const stripe = getStripe()
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price: proPriceId(), quantity: 1 }],
    client_reference_id: args.userId,
    metadata: { userId: args.userId },
    ...(args.stripeCustomerId
      ? { customer: args.stripeCustomerId }
      : { customer_email: args.email }),
    success_url: `${appUrl()}/dashboard?upgraded=1`,
    cancel_url: `${appUrl()}/pricing`,
  })
  if (!session.url) throw new Error("Stripe did not return a checkout URL")
  return session.url
}

/** Create a Customer Portal session for managing/cancelling the subscription. */
export async function createBillingPortal(stripeCustomerId: string): Promise<string> {
  const stripe = getStripe()
  const session = await stripe.billingPortal.sessions.create({
    customer: stripeCustomerId,
    return_url: `${appUrl()}/dashboard`,
  })
  return session.url
}
