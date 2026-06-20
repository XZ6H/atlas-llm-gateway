import { registry } from "@/lib/api/registry"
import { z } from "zod"

registry.registerPath({
  method: "post",
  path: "/api/v1/logs",
  operationId: "ingestUsage",
  summary: "Async usage ingestion (default integration — off your critical path)",
  description:
    "Record LLM usage you collected yourself (your app calls the provider directly). " +
    "Authenticate with an Atlas key. Cost is computed from cited pricing on the reported tokens.",
  tags: ["Gateway"],
  request: {
    body: {
      content: {
        "application/json": {
          schema: z.object({
            events: z.array(
              z.object({
                model: z.string(),
                promptTokens: z.number().int(),
                completionTokens: z.number().int(),
                cachedTokens: z.number().int().optional(),
                latencyMs: z.number().int().optional(),
                status: z.number().int().optional(),
              }),
            ),
          }),
        },
      },
    },
  },
  responses: {
    200: {
      description: "Events ingested",
      content: {
        "application/json": {
          schema: z.object({ ingested: z.number().int(), cost_usd: z.number() }),
        },
      },
    },
    400: { description: "Invalid body" },
    401: { description: "Missing or invalid Atlas API key" },
    429: { description: "Plan request quota exceeded" },
  },
})
