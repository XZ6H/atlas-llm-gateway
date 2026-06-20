import { registry } from "@/lib/api/registry"
import { z } from "zod"

registry.registerPath({
  method: "post",
  path: "/api/billing/checkout",
  operationId: "createCheckout",
  summary: "Start a Stripe Checkout session to upgrade to Pro (session-authenticated)",
  tags: ["Billing"],
  responses: {
    200: {
      description: "Checkout URL",
      content: { "application/json": { schema: z.object({ url: z.string().url() }) } },
    },
    401: { description: "Not signed in" },
    503: { description: "Billing not configured" },
  },
})
