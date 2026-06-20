/**
 * OpenAPI spec for GET /api/search
 */
import { registry } from "@/lib/api/registry"
import { ModelSchema } from "@/lib/schemas/model"
import { NewsArticleSchema } from "@/lib/schemas/news"
import { SearchQuerySchema } from "@/lib/schemas/search"
import { z } from "zod"

registry.registerPath({
  method: "get",
  path: "/api/search",
  operationId: "search",
  summary: "Full-text search across models and news",
  tags: ["Search"],
  request: { query: SearchQuerySchema },
  responses: {
    200: {
      description: "Search results grouped by type",
      content: {
        "application/json": {
          schema: z.object({
            data: z.object({
              models: z.array(
                ModelSchema.pick({
                  id: true,
                  slug: true,
                  name: true,
                  lab: true,
                  family: true,
                  status: true,
                }),
              ),
              news: z.array(NewsArticleSchema),
              total: z.number().int(),
            }),
          }),
        },
      },
    },
    400: { description: "Missing or invalid query" },
    429: { description: "Rate limit exceeded" },
  },
})
