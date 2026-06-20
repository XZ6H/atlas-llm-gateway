// Admin session: HMAC-signed cookie containing a timestamp.
// Uses Web Crypto so it works in both Node (server actions) and Edge (middleware) runtimes.

export const SESSION_COOKIE_NAME = "admin_session"
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7 // 7 days

function getSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET
  if (!secret || secret.length < 32) {
    throw new Error("ADMIN_SESSION_SECRET must be set and at least 32 characters long")
  }
  return secret
}

async function hmac(message: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  )
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message))
  return base64UrlEncode(new Uint8Array(sig))
}

function base64UrlEncode(bytes: Uint8Array): string {
  let s = ""
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

export async function createSessionToken(): Promise<string> {
  const issuedAt = Math.floor(Date.now() / 1000).toString()
  const sig = await hmac(issuedAt, getSecret())
  return `${issuedAt}.${sig}`
}

export async function verifySessionToken(token: string | undefined): Promise<boolean> {
  if (!token) return false
  const parts = token.split(".")
  if (parts.length !== 2) return false
  const [issuedAt, sig] = parts
  if (!issuedAt || !sig) return false

  const expected = await hmac(issuedAt, getSecret())
  if (!constantTimeEqual(sig, expected)) return false

  const age = Math.floor(Date.now() / 1000) - Number.parseInt(issuedAt, 10)
  if (!Number.isFinite(age) || age < 0 || age > SESSION_MAX_AGE_SECONDS) return false

  return true
}

export function verifyAdminPassword(submitted: string): boolean {
  const expected = process.env.ADMIN_PASSWORD
  if (!expected || expected.length === 0) return false
  if (submitted.length !== expected.length) return false
  let diff = 0
  for (let i = 0; i < submitted.length; i++) {
    diff |= submitted.charCodeAt(i) ^ expected.charCodeAt(i)
  }
  return diff === 0
}
