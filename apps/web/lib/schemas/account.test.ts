import { describe, expect, it } from "vitest"
import { CreateCredentialSchema, PlanSchema, ProviderSchema, SignupSchema } from "./account"

describe("account schemas", () => {
  it("PlanSchema accepts known plans and rejects others", () => {
    expect(PlanSchema.parse("free")).toBe("free")
    expect(PlanSchema.parse("pro")).toBe("pro")
    expect(() => PlanSchema.parse("enterprise")).toThrow()
  })

  it("ProviderSchema accepts known providers", () => {
    for (const p of ["openai", "anthropic", "google", "groq"]) {
      expect(ProviderSchema.parse(p)).toBe(p)
    }
    expect(() => ProviderSchema.parse("cohere")).toThrow()
  })

  it("SignupSchema requires a valid email and 8+ char password", () => {
    expect(SignupSchema.parse({ email: "a@b.com", password: "longenough" })).toBeTruthy()
    expect(() => SignupSchema.parse({ email: "nope", password: "longenough" })).toThrow()
    expect(() => SignupSchema.parse({ email: "a@b.com", password: "short" })).toThrow()
  })

  it("CreateCredentialSchema validates provider + key length", () => {
    expect(
      CreateCredentialSchema.parse({ provider: "openai", apiKey: "sk-abcdefgh", label: "prod" }),
    ).toMatchObject({ provider: "openai" })
    expect(() => CreateCredentialSchema.parse({ provider: "openai", apiKey: "short" })).toThrow()
  })
})
