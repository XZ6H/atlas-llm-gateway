import { afterAll, beforeAll, describe, expect, it } from "vitest"
import {
  ATLAS_KEY_PREFIX,
  decryptSecret,
  encryptSecret,
  generateApiKey,
  hashApiKey,
  hashPassword,
  last4,
  verifyPassword,
} from "./crypto"

const originalKey = process.env.ENCRYPTION_KEY

beforeAll(() => {
  // 32-byte key, base64
  process.env.ENCRYPTION_KEY = Buffer.alloc(32, 7).toString("base64")
})
afterAll(() => {
  process.env.ENCRYPTION_KEY = originalKey
})

describe("AES-256-GCM secret encryption", () => {
  it("round-trips a provider key", () => {
    const secret = "sk-proj-abcdefghijklmnopqrstuvwxyz1234"
    const enc = encryptSecret(secret)
    expect(enc.ciphertext).not.toContain(secret)
    expect(decryptSecret(enc)).toBe(secret)
  })

  it("produces a unique iv per encryption (non-deterministic ciphertext)", () => {
    const a = encryptSecret("same")
    const b = encryptSecret("same")
    expect(a.iv).not.toBe(b.iv)
    expect(a.ciphertext).not.toBe(b.ciphertext)
  })

  it("fails to decrypt if the auth tag is tampered with", () => {
    const enc = encryptSecret("tamper-me")
    const bad = { ...enc, authTag: Buffer.alloc(16, 0).toString("base64") }
    expect(() => decryptSecret(bad)).toThrow()
  })

  it("last4 returns the trailing 4 chars", () => {
    expect(last4("sk-abcd1234")).toBe("1234")
  })
})

describe("Atlas API keys", () => {
  it("generates a prefixed key and a stable sha256 hash, never storing the raw", () => {
    const key = generateApiKey()
    expect(key.raw.startsWith(ATLAS_KEY_PREFIX)).toBe(true)
    expect(key.prefix).toBe(ATLAS_KEY_PREFIX)
    expect(key.last4).toBe(key.raw.slice(-4))
    expect(key.hash).toBe(hashApiKey(key.raw))
    expect(key.hash).toHaveLength(64)
  })

  it("different keys hash differently; same key hashes the same", () => {
    const a = generateApiKey()
    const b = generateApiKey()
    expect(a.hash).not.toBe(b.hash)
    expect(hashApiKey(a.raw)).toBe(a.hash)
  })
})

describe("password hashing (scrypt)", () => {
  it("verifies the correct password and rejects a wrong one", () => {
    const stored = hashPassword("correct horse battery staple")
    expect(stored.startsWith("scrypt$")).toBe(true)
    expect(verifyPassword("correct horse battery staple", stored)).toBe(true)
    expect(verifyPassword("wrong password", stored)).toBe(false)
  })

  it("rejects a malformed stored hash", () => {
    expect(verifyPassword("x", "not-a-hash")).toBe(false)
  })
})
