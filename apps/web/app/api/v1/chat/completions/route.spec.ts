/**
 * OpenAPI registration for the gateway chat-completions endpoint.
 * The request/response bodies are the OpenAI Chat Completions schema; we document
 * the Atlas-specific routing + auth here rather than re-spec the whole OpenAI shape.
 */
import { registry } from "@/lib/api/registry"
import { z } from "zod"

registry.registerPath({
  method: "post",
  path: "/api/v1/chat/completions",
  operationId: "createChatCompletion",
  summary: "OpenAI-compatible chat completions, proxied to the routed provider and metered",
  description:
    "Authenticate with an Atlas key (Bearer atlas_sk_…). `model` may be provider-prefixed " +
    "(e.g. `anthropic/claude-opus-4-8`) or a recognized bare id. The call is forwarded to the " +
    "provider's OpenAI-compatible endpoint using your stored provider key and logged with cost.",
  tags: ["Gateway"],
  request: {
    body: {
      content: {
        "application/json": {
          schema: z
            .object({
              model: z.string().openapi({ example: "anthropic/claude-opus-4-8" }),
              messages: z.array(z.object({ role: z.string(), content: z.unknown() })),
              stream: z.boolean().optional(),
            })
            .passthrough(),
        },
      },
    },
  },
  responses: {
    200: { description: "OpenAI-compatible completion (or text/event-stream when stream=true)" },
    400: { description: "Unroutable model or missing provider key" },
    401: { description: "Missing or invalid Atlas API key" },
    402: { description: "Per-key monthly budget exhausted" },
    429: { description: "Plan request quota exceeded" },
    502: { description: "Upstream provider error" },
  },
})
