import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const ORIGINAL_ENV = { ...process.env }

beforeEach(() => {
  process.env.ADMIN_SESSION_SECRET = "x".repeat(48)
  process.env.ADMIN_PASSWORD = "hunter2-very-secure"
  vi.resetModules()
})

afterEach(() => {
  process.env = { ...ORIGINAL_ENV }
})

describe("createSessionToken / verifySessionToken", () => {
  it("creates a token that verifies", async () => {
    const { createSessionToken, verifySessionToken } = await import("./session")
    const token = await createSessionToken()
    expect(token).toMatch(/^\d+\.[A-Za-z0-9_-]+$/)
    expect(await verifySessionToken(token)).toBe(true)
  })

  it("rejects undefined token", async () => {
    const { verifySessionToken } = await import("./session")
    expect(await verifySessionToken(undefined)).toBe(false)
  })

  it("rejects malformed token", async () => {
    const { verifySessionToken } = await import("./session")
    expect(await verifySessionToken("not-a-token")).toBe(false)
    expect(await verifySessionToken("a.b.c")).toBe(false)
    expect(await verifySessionToken("")).toBe(false)
  })

  it("rejects tampered signature", async () => {
    const { createSessionToken, verifySessionToken } = await import("./session")
    const token = await createSessionToken()
    const [ts] = token.split(".")
    const tampered = `${ts}.AAAA_tampered`
    expect(await verifySessionToken(tampered)).toBe(false)
  })

  it("rejects tampered timestamp (signature mismatch)", async () => {
    const { createSessionToken, verifySessionToken } = await import("./session")
    const token = await createSessionToken()
    const [, sig] = token.split(".")
    const future = String(Math.floor(Date.now() / 1000) + 100)
    const tampered = `${future}.${sig}`
    expect(await verifySessionToken(tampered)).toBe(false)
  })

  it("rejects expired tokens", async () => {
    const { verifySessionToken } = await import("./session")
    // Build a valid signature but with a timestamp 8 days ago
    const eightDaysAgo = Math.floor(Date.now() / 1000) - 60 * 60 * 24 * 8
    const { createSessionToken } = await import("./session")
    // Hack: monkey patch Date.now to forge an old token
    const originalNow = Date.now
    Date.now = () => eightDaysAgo * 1000
    try {
      const oldToken = await createSessionToken()
      Date.now = originalNow
      expect(await verifySessionToken(oldToken)).toBe(false)
    } finally {
      Date.now = originalNow
    }
  })

  it("rejects tokens signed with a different secret", async () => {
    const { createSessionToken } = await import("./session")
    const token = await createSessionToken()
    process.env.ADMIN_SESSION_SECRET = "y".repeat(48)
    vi.resetModules()
    const { verifySessionToken } = await import("./session")
    expect(await verifySessionToken(token)).toBe(false)
  })

  it("throws if secret is missing or too short", async () => {
    delete process.env.ADMIN_SESSION_SECRET
    vi.resetModules()
    const { createSessionToken } = await import("./session")
    await expect(createSessionToken()).rejects.toThrow(/32 characters/)
  })
})

describe("verifyAdminPassword", () => {
  it("returns true for matching password", async () => {
    const { verifyAdminPassword } = await import("./session")
    expect(verifyAdminPassword("hunter2-very-secure")).toBe(true)
  })

  it("returns false for wrong password", async () => {
    const { verifyAdminPassword } = await import("./session")
    expect(verifyAdminPassword("wrong")).toBe(false)
    expect(verifyAdminPassword("")).toBe(false)
    expect(verifyAdminPassword("hunter2-very-secur")).toBe(false) // off by one
  })

  it("returns false if ADMIN_PASSWORD is not set", async () => {
    delete process.env.ADMIN_PASSWORD
    vi.resetModules()
    const { verifyAdminPassword } = await import("./session")
    expect(verifyAdminPassword("anything")).toBe(false)
  })
})
