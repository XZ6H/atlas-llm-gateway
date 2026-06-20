import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth/session"
import { Ratelimit } from "@upstash/ratelimit"
import { Redis } from "@upstash/redis"
import { type NextRequest, NextResponse } from "next/server"

// Only enable rate limiting when Upstash is configured
const ratelimit =
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    ? new Ratelimit({
        redis: Redis.fromEnv(),
        limiter: Ratelimit.slidingWindow(60, "1 m"),
        analytics: true,
      })
    : null

async function gateAdmin(request: NextRequest): Promise<NextResponse | null> {
  const pathname = request.nextUrl.pathname

  // Login page itself is public
  if (pathname === "/admin/login" || pathname.startsWith("/admin/login/")) {
    return null
  }
  if (!pathname.startsWith("/admin")) return null

  // No secret configured → block admin entirely in non-dev environments
  if (!process.env.ADMIN_SESSION_SECRET || !process.env.ADMIN_PASSWORD) {
    if (process.env.NODE_ENV === "production") {
      return new NextResponse("Admin auth not configured", { status: 503 })
    }
    return null
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value
  const ok = await verifySessionToken(token)
  if (ok) return null

  const loginUrl = new URL("/admin/login", request.url)
  loginUrl.searchParams.set("redirect_to", pathname + request.nextUrl.search)
  return NextResponse.redirect(loginUrl)
}

async function rateLimitApi(request: NextRequest): Promise<NextResponse | null> {
  if (!request.nextUrl.pathname.startsWith("/api/")) return null
  if (request.nextUrl.pathname.startsWith("/api/admin")) return null
  if (!ratelimit) return null

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "anonymous"
  const { success, limit, remaining, reset } = await ratelimit.limit(ip)

  if (!success) {
    return NextResponse.json(
      { error: "Too many requests. Please slow down." },
      {
        status: 429,
        headers: {
          "X-RateLimit-Limit": String(limit),
          "X-RateLimit-Remaining": "0",
          "X-RateLimit-Reset": String(reset),
          "Retry-After": String(Math.ceil((reset - Date.now()) / 1000)),
        },
      },
    )
  }

  const response = NextResponse.next()
  response.headers.set("X-RateLimit-Limit", String(limit))
  response.headers.set("X-RateLimit-Remaining", String(remaining))
  return response
}

export async function middleware(request: NextRequest) {
  const adminResponse = await gateAdmin(request)
  if (adminResponse) return adminResponse

  const rateResponse = await rateLimitApi(request)
  if (rateResponse) return rateResponse

  return NextResponse.next()
}

export const config = {
  matcher: ["/api/:path*", "/admin/:path*"],
}
