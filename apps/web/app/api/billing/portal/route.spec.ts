import { registry } from "@/lib/api/registry"
import { z } from "zod"

registry.registerPath({
  method: "post",
  path: "/api/billing/portal",
  operationId: "createBillingPortal",
  summary: "Open the Stripe Customer Portal (session-authenticated)",
  tags: ["Billing"],
  responses: {
    200: {
      description: "Portal URL",
      content: { "application/json": { schema: z.object({ url: z.string().url() }) } },
    },
    400: { description: "No billing account to manage" },
    401: { description: "Not signed in" },
  },
})
