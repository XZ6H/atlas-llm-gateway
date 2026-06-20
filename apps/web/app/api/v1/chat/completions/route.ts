import { runGatewayRequest } from "@/lib/gateway/runtime"
import { getDb } from "@of-fandom/db"
import type { AnyPgDb } from "@of-fandom/db"

// Node runtime: we use node:crypto (AES-GCM, scrypt) for credential decryption.
export const runtime = "nodejs"
// Never cache; this is a live proxy.
export const dynamic = "force-dynamic"

export async function POST(req: Request) {
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return new Response(
      JSON.stringify({ error: { message: "Invalid JSON body.", type: "invalid_request_error" } }),
      { status: 400, headers: { "content-type": "application/json" } },
    )
  }

  const db = getDb() as unknown as AnyPgDb
  return runGatewayRequest(db, {
    authorization: req.headers.get("authorization"),
    body,
  })
}
