import { type TestDb, createTestDb } from "@/__tests__/helpers/db"
// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import {
  getActiveApiKeyByRaw,
  issueApiKey,
  listApiKeys,
  revokeApiKey,
  touchApiKey,
} from "./api-keys"
import {
  addCredential,
  deleteCredential,
  getDecryptedProviderKey,
  listCredentials,
} from "./credentials"
import { createUser } from "./users"

const originalKey = process.env.ENCRYPTION_KEY

describe("credentials + api-keys DB (with crypto)", () => {
  let db: TestDb
  let teardown: () => Promise<void>
  let userId: string

  beforeAll(async () => {
    process.env.ENCRYPTION_KEY = Buffer.alloc(32, 9).toString("base64")
    ;({ db, teardown } = await createTestDb())
    const user = await createUser(db, { email: "g3@example.com", passwordHash: "h" })
    userId = user.id
  }, 60_000)

  afterAll(async () => {
    process.env.ENCRYPTION_KEY = originalKey
    await teardown()
  })

  it("stores a provider key encrypted and only exposes last4", async () => {
    const secret = "sk-proj-SECRET-value-7777"
    const row = await addCredential(db, {
      userId,
      provider: "openai",
      apiKey: secret,
      label: "prod",
    })
    expect(row.last4).toBe("7777")
    expect(row.ciphertext).not.toContain(secret)
    const list = await listCredentials(db, userId)
    expect(list).toHaveLength(1)
    // the row carries no plaintext field at all
    expect(JSON.stringify(row)).not.toContain(secret)
  })

  it("decrypts the provider key for request-time use", async () => {
    expect(await getDecryptedProviderKey(db, userId, "openai")).toBe("sk-proj-SECRET-value-7777")
    expect(await getDecryptedProviderKey(db, userId, "anthropic")).toBeNull()
  })

  it("deletes a credential scoped to its owner", async () => {
    const row = await addCredential(db, { userId, provider: "groq", apiKey: "gsk_abcd1234" })
    expect(await deleteCredential(db, "00000000-0000-0000-0000-000000000000", row.id)).toBe(false)
    expect(await deleteCredential(db, userId, row.id)).toBe(true)
  })

  it("issues an Atlas key, resolves it by raw value, and never returns the raw again", async () => {
    const { row, raw } = await issueApiKey(db, { userId, label: "default", budgetUsdMonthly: 50 })
    expect(raw.startsWith("atlas_sk_")).toBe(true)
    expect(row.budgetUsdMonthly).toBe("50.0000")
    const resolved = await getActiveApiKeyByRaw(db, raw)
    expect(resolved?.id).toBe(row.id)
    const listed = await listApiKeys(db, userId)
    expect(JSON.stringify(listed)).not.toContain(raw)
  })

  it("revokes a key so it no longer resolves", async () => {
    const { row, raw } = await issueApiKey(db, { userId })
    await touchApiKey(db, row.id)
    expect(await getActiveApiKeyByRaw(db, raw)).not.toBeNull()
    expect(await revokeApiKey(db, userId, row.id)).toBe(true)
    expect(await getActiveApiKeyByRaw(db, raw)).toBeNull()
  })
})
