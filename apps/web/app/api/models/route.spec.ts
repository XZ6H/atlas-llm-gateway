/**
 * OpenAPI spec for GET /api/models
 * Co-located with the route — update this when the route changes.
 * Auto-discovered by scripts/generate-openapi.ts
 */
import { registry } from "@/lib/api/registry"
import { ModelListQuerySchema, ModelSchema } from "@/lib/schemas/model"
import { z } from "zod"

registry.registerPath({
  method: "get",
  path: "/api/models",
  operationId: "listModels",
  summary: "List models with cursor-based pagination",
  tags: ["Models"],
  request: { query: ModelListQuerySchema },
  responses: {
    200: {
      description: "Paginated list of models",
      content: {
        "application/json": {
          schema: z.object({
            data: z.array(ModelSchema),
            meta: z.object({
              nextCursor: z.string().nullable(),
              total: z.number().int(),
            }),
          }),
        },
      },
    },
    400: { description: "Invalid query parameters" },
    429: { description: "Rate limit exceeded" },
  },
})
