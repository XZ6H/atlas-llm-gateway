import { type TestDb, createTestDb } from "@/__tests__/helpers/db"
// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import {
  createSession,
  createUser,
  deleteSession,
  getUserByEmail,
  getUserById,
  getUserBySessionTokenHash,
  getUserByStripeCustomerId,
  setStripeCustomerId,
  setUserPlan,
} from "./users"

describe("users + sessions DB", () => {
  let db: TestDb
  let teardown: () => Promise<void>

  beforeAll(async () => {
    ;({ db, teardown } = await createTestDb())
  }, 60_000)

  afterAll(async () => {
    await teardown()
  })

  it("creates a user, defaults to free plan, and looks up by email (case-insensitive)", async () => {
    const user = await createUser(db, { email: "Dev@Example.com", passwordHash: "hash" })
    expect(user.plan).toBe("free")
    expect(user.email).toBe("dev@example.com")
    expect(await getUserByEmail(db, "dev@example.com")).not.toBeNull()
    expect(await getUserByEmail(db, "DEV@EXAMPLE.COM")).not.toBeNull()
    expect(await getUserById(db, user.id)).not.toBeNull()
  })

  it("rejects duplicate email", async () => {
    await createUser(db, { email: "dup@example.com", passwordHash: "h" })
    await expect(createUser(db, { email: "dup@example.com", passwordHash: "h" })).rejects.toThrow()
  })

  it("upgrades plan and links a stripe customer", async () => {
    const user = await createUser(db, { email: "pro@example.com", passwordHash: "h" })
    await setUserPlan(db, user.id, "pro")
    await setStripeCustomerId(db, user.id, "cus_123")
    expect((await getUserById(db, user.id))?.plan).toBe("pro")
    expect((await getUserByStripeCustomerId(db, "cus_123"))?.id).toBe(user.id)
  })

  it("resolves a user by live session token hash and expires/deletes correctly", async () => {
    const user = await createUser(db, { email: "sess@example.com", passwordHash: "h" })

    await createSession(db, {
      userId: user.id,
      tokenHash: "live-hash",
      expiresAt: new Date(Date.now() + 60_000),
    })
    expect((await getUserBySessionTokenHash(db, "live-hash"))?.id).toBe(user.id)

    await createSession(db, {
      userId: user.id,
      tokenHash: "expired-hash",
      expiresAt: new Date(Date.now() - 60_000),
    })
    expect(await getUserBySessionTokenHash(db, "expired-hash")).toBeNull()

    await deleteSession(db, "live-hash")
    expect(await getUserBySessionTokenHash(db, "live-hash")).toBeNull()
  })
})
