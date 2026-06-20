import { NextResponse } from "next/server"
import { z } from "zod"

const NewModelSchema = z.object({
  type: z.literal("new_model"),
  modelName: z.string().min(1).max(200),
  referenceUrl: z.string().url(),
  notes: z.string().max(1000).optional(),
})

const InaccuracySchema = z.object({
  type: z.literal("inaccuracy"),
  modelSlug: z.string().min(1).max(100),
  field: z.string().min(1).max(100),
  correction: z.string().min(1).max(2000),
  sourceUrl: z.string().url().optional(),
})

const SuggestionSchema = z.discriminatedUnion("type", [NewModelSchema, InaccuracySchema])

export async function POST(req: Request) {
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 })
  }

  const parsed = SuggestionSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.message }, { status: 400 })
  }

  // Phase 1: log to console / queue for manual review.
  // Phase 2: persist to suggestions table or forward to Trigger.dev.
  console.log("[suggest]", JSON.stringify(parsed.data))

  return NextResponse.json(
    { message: "Thank you — your suggestion has been received and will be reviewed." },
    { status: 202 },
  )
}
