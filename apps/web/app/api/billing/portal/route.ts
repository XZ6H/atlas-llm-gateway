import { getCurrentUser } from "@/lib/auth/user-session"
import { createBillingPortal, isBillingConfigured } from "@/lib/billing/stripe"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST() {
  const user = await getCurrentUser()
  if (!user) return Response.json({ error: "Not signed in." }, { status: 401 })
  if (!isBillingConfigured() || !user.stripeCustomerId) {
    return Response.json({ error: "No billing account to manage." }, { status: 400 })
  }
  try {
    const url = await createBillingPortal(user.stripeCustomerId)
    return Response.json({ url })
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 })
  }
}
