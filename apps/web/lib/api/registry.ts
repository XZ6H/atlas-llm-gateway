/**
 * Single OpenAPI registry instance for the entire app.
 * Import this — never create a new OpenAPIRegistry() anywhere else.
 *
 * Also calls extendZodWithOpenApi(z) exactly once here so import order
 * in schema files doesn't matter.
 */
import { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi"
import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi"
import { z } from "zod"

extendZodWithOpenApi(z)

export const registry = new OpenAPIRegistry()
