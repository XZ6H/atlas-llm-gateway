import { NextResponse } from "next/server"
import type { ZodError } from "zod"

export type ApiResponse<T> = { data: T; meta?: PaginationMeta; error?: never }
export type ApiErrorResponse = { data?: never; error: string }
export type PaginationMeta = { nextCursor: string | null; total: number }

export function ok<T>(data: T, meta?: PaginationMeta, status = 200) {
  const body: ApiResponse<T> = meta !== undefined ? { data, meta } : { data }
  return NextResponse.json<ApiResponse<T>>(body, { status })
}

export function err(message: string, status = 400) {
  return NextResponse.json<ApiErrorResponse>({ error: message }, { status })
}

export function notFound(resource = "Resource") {
  return err(`${resource} not found`, 404)
}

export function parseRequest<T>(
  schema: {
    safeParse: (v: unknown) => { success: true; data: T } | { success: false; error: ZodError }
  },
  input: unknown,
): { data: T; response?: never } | { data?: never; response: NextResponse } {
  const result = schema.safeParse(input)
  if (!result.success) {
    const message = result.error.errors.map((e) => `${e.path.join(".")}: ${e.message}`).join(", ")
    return { response: err(message, 400) }
  }
  return { data: result.data }
}
