import * as fs from "node:fs"
import * as path from "node:path"
/**
 * Serves the OpenAPI spec as JSON for Scalar and openapi-fetch.
 * Only available in development.
 */
import { NextResponse } from "next/server"
import * as yaml from "yaml"

export function GET() {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  const specPath = path.resolve(process.cwd(), "../../specs/openapi.yaml")

  if (!fs.existsSync(specPath)) {
    return NextResponse.json({ error: "Spec not found. Run: pnpm spec:generate" }, { status: 404 })
  }

  const spec = yaml.parse(fs.readFileSync(specPath, "utf-8"))
  return NextResponse.json(spec)
}
