import { createHash, randomBytes } from "node:crypto"
import { createSession, deleteSession, getUserBySessionTokenHash } from "@/lib/db/users"
import { getDb } from "@of-fandom/db"
import type { AnyPgDb, DbUser } from "@of-fandom/db"
import { cookies } from "next/headers"

export const USER_SESSION_COOKIE = "atlas_session"
const SESSION_TTL_DAYS = 30

export function hashToken(raw: string): string {
  return createHash("sha256").update(raw).digest("hex")
}

/** Issue a session for a user: store the hash, set the cookie, return nothing sensitive. */
export async function startSession(userId: string): Promise<void> {
  const raw = randomBytes(32).toString("base64url")
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000)
  const db = getDb() as unknown as AnyPgDb
  await createSession(db, { userId, tokenHash: hashToken(raw), expiresAt })

  const store = await cookies()
  store.set(USER_SESSION_COOKIE, raw, {
    httpOnly: true,
    // Secure only when served over HTTPS (prod). Deriving from the app URL keeps
    // cookies working over http://localhost (dev + e2e) — WebKit drops Secure cookies there.
    secure: (process.env.NEXT_PUBLIC_APP_URL ?? "").startsWith("https://"),
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_DAYS * 24 * 60 * 60,
  })
}

/** Resolve the current logged-in user from the session cookie, or null. */
export async function getCurrentUser(): Promise<DbUser | null> {
  const store = await cookies()
  const raw = store.get(USER_SESSION_COOKIE)?.value
  if (!raw) return null
  const db = getDb() as unknown as AnyPgDb
  return getUserBySessionTokenHash(db, hashToken(raw))
}

export async function endSession(): Promise<void> {
  const store = await cookies()
  const raw = store.get(USER_SESSION_COOKIE)?.value
  if (raw) {
    const db = getDb() as unknown as AnyPgDb
    await deleteSession(db, hashToken(raw))
  }
  store.delete(USER_SESSION_COOKIE)
}
