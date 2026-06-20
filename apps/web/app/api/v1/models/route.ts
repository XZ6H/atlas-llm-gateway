import { getActiveApiKeyByRaw } from "@/lib/db/api-keys"
import { listPricingCandidates } from "@/lib/db/model-pricing"
import { resolveRoute } from "@/lib/gateway/providers"
import { getDb } from "@of-fandom/db"
import type { AnyPgDb } from "@of-fandom/db"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/**
 * OpenAI-compatible model list: the models the caller can route to, in `<provider>/<slug>`
 * form (the gateway routing convention). Requires a valid Atlas key.
 */
export async function GET(req: Request) {
  const auth = req.headers.get("authorization")
  const raw = auth?.match(/^Bearer\s+(.+)$/i)?.[1]?.trim()
  const db = getDb() as unknown as AnyPgDb
  if (!raw || !(await getActiveApiKeyByRaw(db, raw))) {
    return new Response(
      JSON.stringify({
        error: { message: "Invalid or missing Atlas API key.", type: "authentication_error" },
      }),
      { status: 401, headers: { "content-type": "application/json" } },
    )
  }

  const candidates = await listPricingCandidates(db)
  const data = candidates
    .map((c) => {
      // map atlas slug to a routable "<provider>/<slug>" id via inference
      try {
        const r = resolveRoute(c.slug)
        return { id: `${r.provider}/${c.slug}`, object: "model", owned_by: c.lab }
      } catch {
        return null
      }
    })
    .filter((m): m is { id: string; object: string; owned_by: string } => m !== null)

  return Response.json({ object: "list", data })
}
