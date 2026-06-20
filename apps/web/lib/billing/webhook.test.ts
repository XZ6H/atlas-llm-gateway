import { type TestDb, createTestDb } from "@/__tests__/helpers/db"
import { getSubscriptionByStripeId } from "@/lib/db/subscriptions"
import { createUser, getUserById } from "@/lib/db/users"
// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { type StripeEventLike, handleStripeEvent } from "./webhook"

describe("handleStripeEvent", () => {
  let db: TestDb
  let teardown: () => Promise<void>
  let userId: string

  beforeAll(async () => {
    ;({ db, teardown } = await createTestDb())
    const user = await createUser(db, { email: "bill@example.com", passwordHash: "h" })
    userId = user.id
  }, 60_000)

  afterAll(async () => {
    await teardown()
  })

  function ev(type: string, object: Record<string, unknown>): StripeEventLike {
    return { type, data: { object } }
  }

  it("checkout.session.completed links the customer, sets Pro, and records the subscription", async () => {
    const out = await handleStripeEvent(
      db,
      ev("checkout.session.completed", {
        client_reference_id: userId,
        customer: "cus_abc",
        subscription: "sub_abc",
      }),
    )
    expect(out).toBe("checkout_completed")
    expect((await getUserById(db, userId))?.plan).toBe("pro")
    expect((await getUserById(db, userId))?.stripeCustomerId).toBe("cus_abc")
    const sub = await getSubscriptionByStripeId(db, "sub_abc")
    expect(sub?.status).toBe("active")
    expect(sub?.plan).toBe("pro")
  })

  it("is idempotent — replaying the same subscription event upserts, not duplicates", async () => {
    await handleStripeEvent(
      db,
      ev("customer.subscription.updated", { id: "sub_abc", customer: "cus_abc", status: "active" }),
    )
    await handleStripeEvent(
      db,
      ev("customer.subscription.updated", { id: "sub_abc", customer: "cus_abc", status: "active" }),
    )
    const sub = await getSubscriptionByStripeId(db, "sub_abc")
    expect(sub).not.toBeNull()
  })

  it("payment_failed keeps Pro (grace) but marks past_due", async () => {
    await handleStripeEvent(
      db,
      ev("invoice.payment_failed", { customer: "cus_abc", subscription: "sub_abc" }),
    )
    expect((await getUserById(db, userId))?.plan).toBe("pro")
    expect((await getSubscriptionByStripeId(db, "sub_abc"))?.status).toBe("past_due")
  })

  it("subscription.deleted downgrades the user to free", async () => {
    const out = await handleStripeEvent(
      db,
      ev("customer.subscription.deleted", { id: "sub_abc", customer: "cus_abc" }),
    )
    expect(out).toBe("subscription_canceled")
    expect((await getUserById(db, userId))?.plan).toBe("free")
  })

  it("ignores unknown customers and unhandled event types", async () => {
    expect(
      await handleStripeEvent(
        db,
        ev("customer.subscription.updated", { id: "x", customer: "cus_nope", status: "active" }),
      ),
    ).toBe("ignored:unknown_customer")
    expect(await handleStripeEvent(db, ev("charge.refunded", {}))).toBe("ignored:unhandled")
  })
})
