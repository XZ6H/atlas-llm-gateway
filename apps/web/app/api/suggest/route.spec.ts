/**
 * OpenAPI spec for POST /api/suggest
 */
import { registry } from "@/lib/api/registry"
import { z } from "zod"

registry.registerPath({
  method: "post",
  path: "/api/suggest",
  operationId: "suggest",
  summary: "Suggest a new model or report an inaccuracy",
  tags: ["Community"],
  request: {
    body: {
      content: {
        "application/json": {
          schema: z.discriminatedUnion("type", [
            z.object({
              type: z.literal("new_model"),
              modelName: z.string().min(1).max(200),
              referenceUrl: z.string().url(),
              notes: z.string().max(1000).optional(),
            }),
            z.object({
              type: z.literal("inaccuracy"),
              modelSlug: z.string().min(1).max(100),
              field: z.string().min(1).max(100),
              correction: z.string().min(1).max(2000),
              sourceUrl: z.string().url().optional(),
            }),
          ]),
        },
      },
    },
  },
  responses: {
    202: { description: "Suggestion received for review" },
    400: { description: "Invalid suggestion payload" },
    429: { description: "Rate limit exceeded" },
  },
})
