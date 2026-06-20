import { registry } from "@/lib/api/registry"
import { z } from "zod"

registry.registerPath({
  method: "post",
  path: "/api/billing/webhook",
  operationId: "stripeWebhook",
  summary: "Stripe webhook receiver (signature-verified)",
  description: "Applies subscription lifecycle events to user plans. Not called directly.",
  tags: ["Billing"],
  responses: {
    200: {
      description: "Event processed",
      content: {
        "application/json": {
          schema: z.object({ received: z.boolean(), outcome: z.string() }),
        },
      },
    },
    400: { description: "Signature verification failed" },
    503: { description: "Webhook not configured" },
  },
})
