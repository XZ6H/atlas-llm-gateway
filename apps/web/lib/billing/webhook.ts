import { upsertSubscription } from "@/lib/db/subscriptions"
import { getUserByStripeCustomerId, setStripeCustomerId, setUserPlan } from "@/lib/db/users"
import type { Plan } from "@/lib/schemas/account"
import type { AnyPgDb } from "@of-fandom/db"

/**
 * Minimal shape of the Stripe events we handle. The route verifies the signature and
 * passes the parsed event here; keeping this loosely typed makes the core unit-testable
 * with plain fixtures (no Stripe SDK / network). Source of truth is Stripe — see ADR-008.
 */
export type StripeEventLike = {
  type: string
  data: { object: Record<string, unknown> }
}

function planForStatus(status: string): Plan {
  // active/trialing keep Pro; past_due retains Pro (grace); everything else drops to free.
  if (status === "active" || status === "trialing" || status === "past_due") return "pro"
  return "free"
}

function periodEnd(obj: Record<string, unknown>): Date | null {
  const ts = obj.current_period_end
  return typeof ts === "number" ? new Date(ts * 1000) : null
}

/** Apply a verified Stripe event to our DB. Idempotent. Returns a short outcome tag. */
export async function handleStripeEvent(db: AnyPgDb, event: StripeEventLike): Promise<string> {
  const obj = event.data.object

  switch (event.type) {
    case "checkout.session.completed": {
      const userId =
        (obj.client_reference_id as string) || ((obj.metadata as { userId?: string })?.userId ?? "")
      const customer = obj.customer as string | undefined
      const subscription = obj.subscription as string | undefined
      if (!userId) return "ignored:no_user"
      if (customer) await setStripeCustomerId(db, userId, customer)
      await setUserPlan(db, userId, "pro")
      if (subscription) {
        await upsertSubscription(db, {
          userId,
          stripeSubscriptionId: subscription,
          plan: "pro",
          status: "active",
        })
      }
      return "checkout_completed"
    }

    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const customer = obj.customer as string | undefined
      const subId = obj.id as string | undefined
      const status =
        event.type === "customer.subscription.deleted" ? "canceled" : (obj.status as string)
      if (!customer) return "ignored:no_customer"
      const user = await getUserByStripeCustomerId(db, customer)
      if (!user) return "ignored:unknown_customer"
      const plan = planForStatus(status)
      await setUserPlan(db, user.id, plan)
      if (subId) {
        await upsertSubscription(db, {
          userId: user.id,
          stripeSubscriptionId: subId,
          plan,
          status,
          currentPeriodEnd: periodEnd(obj),
        })
      }
      return `subscription_${status}`
    }

    case "invoice.payment_failed": {
      const customer = obj.customer as string | undefined
      const subId = obj.subscription as string | undefined
      if (!customer || !subId) return "ignored:no_customer"
      const user = await getUserByStripeCustomerId(db, customer)
      if (!user) return "ignored:unknown_customer"
      // keep Pro (grace), but record the dunning state
      await upsertSubscription(db, {
        userId: user.id,
        stripeSubscriptionId: subId,
        plan: "pro",
        status: "past_due",
      })
      return "payment_failed"
    }

    default:
      return "ignored:unhandled"
  }
}
