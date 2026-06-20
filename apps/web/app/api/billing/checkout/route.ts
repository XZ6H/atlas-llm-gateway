import { getCurrentUser } from "@/lib/auth/user-session"
import { createProCheckout, isBillingConfigured } from "@/lib/billing/stripe"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST() {
  const user = await getCurrentUser()
  if (!user) return Response.json({ error: "Not signed in." }, { status: 401 })
  if (!isBillingConfigured()) {
    return Response.json({ error: "Billing is not configured." }, { status: 503 })
  }
  if (user.plan !== "free") {
    return Response.json({ error: "You're already on a paid plan." }, { status: 400 })
  }
  try {
    const url = await createProCheckout({
      userId: user.id,
      email: user.email,
      stripeCustomerId: user.stripeCustomerId,
    })
    return Response.json({ url })
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 })
  }
}
