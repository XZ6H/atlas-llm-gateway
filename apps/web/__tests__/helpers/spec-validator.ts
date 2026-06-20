import * as fs from "node:fs"
import * as path from "node:path"
/**
 * Response validator for route handler tests.
 * Validates that a route handler's response body conforms to the
 * OpenAPI spec for its operationId.
 *
 * Usage in a route test:
 *   import { expectResponseMatchesSpec } from "@/__tests__/helpers/spec-validator"
 *   const res = await GET(request)
 *   await expectResponseMatchesSpec(res, "listCreators", 200)
 */
import Ajv from "ajv"
import addFormats from "ajv-formats"
import type { NextResponse } from "next/server"
import { expect } from "vitest"
import * as yaml from "yaml"

const ajv = new Ajv({ allErrors: true, strict: false })
addFormats(ajv)

let _spec: Record<string, unknown> | null = null

function loadSpec() {
  if (_spec) return _spec
  const specPath = path.resolve(__dirname, "../../../../specs/openapi.yaml")
  if (!fs.existsSync(specPath)) {
    throw new Error("specs/openapi.yaml not found — run pnpm spec:generate first")
  }
  _spec = yaml.parse(fs.readFileSync(specPath, "utf-8")) as Record<string, unknown>
  return _spec
}

export async function expectResponseMatchesSpec(
  response: Response | NextResponse,
  operationId: string,
  expectedStatus: number,
): Promise<void> {
  const spec = loadSpec()
  const paths = spec.paths as Record<
    string,
    Record<
      string,
      {
        operationId?: string
        responses?: Record<string, { content?: Record<string, { schema?: unknown }> }>
      }
    >
  >

  // Find the path entry for this operationId
  let schema: unknown = null
  for (const [, methods] of Object.entries(paths)) {
    for (const [, operation] of Object.entries(methods)) {
      if (operation.operationId === operationId) {
        const responseSpec = operation.responses?.[String(expectedStatus)]
        schema = responseSpec?.content?.["application/json"]?.schema
        break
      }
    }
  }

  if (!schema) {
    throw new Error(
      `No schema found for operationId "${operationId}" with status ${expectedStatus}`,
    )
  }

  expect(response.status).toBe(expectedStatus)

  const body = await response.clone().json()
  const validate = ajv.compile(schema as object)
  const valid = validate(body)

  if (!valid) {
    const errors = validate.errors
      ?.map((e) => `  ${e.instancePath || "root"}: ${e.message}`)
      .join("\n")
    throw new Error(`Response body does not match OpenAPI spec for ${operationId}:\n${errors}`)
  }
}
