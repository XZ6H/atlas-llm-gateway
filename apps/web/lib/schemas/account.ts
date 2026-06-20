import { z } from "zod"
// extendZodWithOpenApi is called once in lib/api/registry.ts — not here

export const PlanSchema = z.enum(["free", "pro", "team"])

export const ProviderSchema = z.enum([
  "openai",
  "anthropic",
  "google",
  "groq",
  "openrouter",
  "xai",
  "deepseek",
])

export const SignupSchema = z.object({
  email: z.string().email().max(320),
  password: z.string().min(8).max(200),
})

export const LoginSchema = SignupSchema

export const CreateApiKeySchema = z.object({
  label: z.string().min(1).max(100).optional(),
  budgetUsdMonthly: z.number().positive().max(1_000_000).nullable().optional(),
})

export const CreateCredentialSchema = z.object({
  provider: ProviderSchema,
  apiKey: z.string().min(8).max(500),
  label: z.string().min(1).max(100).optional(),
})

// Safe public shapes (never leak hashes/ciphertext/plaintext)
export const PublicApiKeySchema = z.object({
  id: z.string().uuid(),
  prefix: z.string(),
  last4: z.string(),
  label: z.string().nullable(),
  budgetUsdMonthly: z.number().nullable(),
  lastUsedAt: z.date().nullable(),
  revokedAt: z.date().nullable(),
  createdAt: z.date(),
})

export const PublicCredentialSchema = z.object({
  id: z.string().uuid(),
  provider: ProviderSchema,
  label: z.string().nullable(),
  last4: z.string(),
  createdAt: z.date(),
})

export type Plan = z.infer<typeof PlanSchema>
export type Provider = z.infer<typeof ProviderSchema>
export type SignupInput = z.infer<typeof SignupSchema>
export type CreateApiKeyInput = z.infer<typeof CreateApiKeySchema>
export type CreateCredentialInput = z.infer<typeof CreateCredentialSchema>
