import { runIngest } from "@/lib/gateway/ingest"
import { getDb } from "@of-fandom/db"
import type { AnyPgDb } from "@of-fandom/db"

export const runtime = "nodejs"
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
  return runIngest(db, { authorization: req.headers.get("authorization"), body })
}
