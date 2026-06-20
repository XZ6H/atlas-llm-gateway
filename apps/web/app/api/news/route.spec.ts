/**
 * OpenAPI spec for GET /api/news
 */
import { registry } from "@/lib/api/registry"
import { NewsArticleSchema, NewsListQuerySchema } from "@/lib/schemas/news"
import { z } from "zod"

registry.registerPath({
  method: "get",
  path: "/api/news",
  operationId: "listNews",
  summary: "List news articles with optional model filter",
  tags: ["News"],
  request: { query: NewsListQuerySchema },
  responses: {
    200: {
      description: "Paginated news articles",
      content: {
        "application/json": {
          schema: z.object({
            data: z.array(NewsArticleSchema),
            meta: z.object({
              nextCursor: z.string().nullable(),
              total: z.number().int(),
            }),
          }),
        },
      },
    },
    429: { description: "Rate limit exceeded" },
  },
})
