import { registry } from "@/lib/api/registry"
import { z } from "zod"

registry.registerPath({
  method: "get",
  path: "/api/v1/models",
  operationId: "listGatewayModels",
  summary: "OpenAI-compatible list of routable models",
  tags: ["Gateway"],
  responses: {
    200: {
      description: "Routable models in <provider>/<slug> form",
      content: {
        "application/json": {
          schema: z.object({
            object: z.literal("list"),
            data: z.array(z.object({ id: z.string(), object: z.string(), owned_by: z.string() })),
          }),
        },
      },
    },
    401: { description: "Missing or invalid Atlas API key" },
  },
})
