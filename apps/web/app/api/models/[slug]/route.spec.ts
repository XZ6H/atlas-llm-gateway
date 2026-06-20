/**
 * OpenAPI spec for GET /api/models/{slug}
 */
import { registry } from "@/lib/api/registry"
import {
  BenchmarkScoreSchema,
  ModelFactSchema,
  ModelSchema,
  PricingSnapshotSchema,
} from "@/lib/schemas/model"
import { NewsArticleSchema } from "@/lib/schemas/news"
import { z } from "zod"

registry.registerPath({
  method: "get",
  path: "/api/models/{slug}",
  operationId: "getModel",
  summary: "Get a model by slug with pricing, benchmarks, facts, and news",
  tags: ["Models"],
  request: {
    params: z.object({ slug: z.string().openapi({ example: "claude-opus-4-8" }) }),
  },
  responses: {
    200: {
      description: "Model detail with pricing history, benchmark scores, facts, and news",
      content: {
        "application/json": {
          schema: z.object({
            data: ModelSchema.extend({
              pricing: z.array(PricingSnapshotSchema),
              benchmarks: z.array(BenchmarkScoreSchema),
              facts: z.array(ModelFactSchema),
              recentNews: z.array(NewsArticleSchema),
            }),
          }),
        },
      },
    },
    404: { description: "Model not found" },
    429: { description: "Rate limit exceeded" },
  },
})
