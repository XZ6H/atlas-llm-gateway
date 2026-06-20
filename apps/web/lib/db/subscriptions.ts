import type { AnyPgDb } from "@of-fandom/db"
import { subscriptionsTable } from "@of-fandom/db"
import { eq } from "drizzle-orm"

export type SubscriptionUpsert = {
  userId: string
  stripeSubscriptionId: string
  plan: string
  status: string
  currentPeriodEnd?: Date | null
}

/** Insert or update a subscription, keyed by the Stripe subscription id (idempotent). */
export async function upsertSubscription(db: AnyPgDb, input: SubscriptionUpsert) {
  const [row] = await db
    .insert(subscriptionsTable)
    .values({
      userId: input.userId,
      stripeSubscriptionId: input.stripeSubscriptionId,
      plan: input.plan,
      status: input.status,
      currentPeriodEnd: input.currentPeriodEnd ?? null,
    })
    .onConflictDoUpdate({
      target: subscriptionsTable.stripeSubscriptionId,
      set: {
        plan: input.plan,
        status: input.status,
        currentPeriodEnd: input.currentPeriodEnd ?? null,
        updatedAt: new Date(),
      },
    })
    .returning()
  if (!row) throw new Error("upsertSubscription: no rows returned")
  return row
}

export async function getSubscriptionByStripeId(db: AnyPgDb, stripeSubscriptionId: string) {
  const [row] = await db
    .select()
    .from(subscriptionsTable)
    .where(eq(subscriptionsTable.stripeSubscriptionId, stripeSubscriptionId))
    .limit(1)
  return row ?? null
}
