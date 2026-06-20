import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto"

/**
 * BYOK secret handling — see ADR-009.
 *  - Provider keys: AES-256-GCM under ENCRYPTION_KEY (32 bytes, base64).
 *  - Atlas keys: random token, stored as sha256 hash, shown once.
 *  - Passwords: scrypt with per-user salt.
 */

function getMasterKey(): Buffer {
  const raw = process.env.ENCRYPTION_KEY
  if (!raw) throw new Error("ENCRYPTION_KEY is not set")
  const key = Buffer.from(raw, "base64")
  if (key.length !== 32) {
    throw new Error("ENCRYPTION_KEY must decode to 32 bytes (base64 of a 256-bit key)")
  }
  return key
}

export type Encrypted = { ciphertext: string; iv: string; authTag: string }

export function encryptSecret(plaintext: string): Encrypted {
  const iv = randomBytes(12)
  const cipher = createCipheriv("aes-256-gcm", getMasterKey(), iv)
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()])
  const authTag = cipher.getAuthTag()
  return {
    ciphertext: ciphertext.toString("base64"),
    iv: iv.toString("base64"),
    authTag: authTag.toString("base64"),
  }
}

export function decryptSecret(enc: Encrypted): string {
  const decipher = createDecipheriv("aes-256-gcm", getMasterKey(), Buffer.from(enc.iv, "base64"))
  decipher.setAuthTag(Buffer.from(enc.authTag, "base64"))
  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(enc.ciphertext, "base64")),
    decipher.final(),
  ])
  return plaintext.toString("utf8")
}

export function last4(secret: string): string {
  return secret.slice(-4)
}

// ─── Atlas API keys ──────────────────────────────────────────────────────────

export const ATLAS_KEY_PREFIX = "atlas_sk_"

export function generateApiKey(): { raw: string; prefix: string; last4: string; hash: string } {
  const raw = ATLAS_KEY_PREFIX + randomBytes(24).toString("base64url")
  return {
    raw,
    prefix: ATLAS_KEY_PREFIX,
    last4: raw.slice(-4),
    hash: hashApiKey(raw),
  }
}

export function hashApiKey(raw: string): string {
  return createHash("sha256").update(raw).digest("hex")
}

// ─── Passwords (scrypt) ────────────────────────────────────────────────────

const SCRYPT_N = 16384
const SCRYPT_r = 8
const SCRYPT_p = 1
const KEYLEN = 32

export function hashPassword(password: string): string {
  const salt = randomBytes(16)
  const derived = scryptSync(password, salt, KEYLEN, { N: SCRYPT_N, r: SCRYPT_r, p: SCRYPT_p })
  return `scrypt$${SCRYPT_N}$${SCRYPT_r}$${SCRYPT_p}$${salt.toString("base64")}$${derived.toString("base64")}`
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split("$")
  if (parts.length !== 6 || parts[0] !== "scrypt") return false
  const [, n, r, p, saltB64, hashB64] = parts
  const salt = Buffer.from(saltB64 as string, "base64")
  const expected = Buffer.from(hashB64 as string, "base64")
  const derived = scryptSync(password, salt, expected.length, {
    N: Number(n),
    r: Number(r),
    p: Number(p),
  })
  return derived.length === expected.length && timingSafeEqual(derived, expected)
}
