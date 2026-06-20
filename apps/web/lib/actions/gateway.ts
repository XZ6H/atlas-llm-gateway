"use server"

import { getCurrentUser } from "@/lib/auth/user-session"
import { countActiveApiKeys, issueApiKey, revokeApiKey, setApiKeyBudget } from "@/lib/db/api-keys"
import { addCredential, deleteCredential, listCredentials } from "@/lib/db/credentials"
import { planLimits } from "@/lib/gateway/plans"
import { CreateCredentialSchema } from "@/lib/schemas/account"
import type { Plan } from "@/lib/schemas/account"
import { getDb } from "@of-fandom/db"
import type { AnyPgDb } from "@of-fandom/db"
import { revalidatePath } from "next/cache"

export type ActionState = { error?: string; success?: boolean; rawKey?: string }

function db() {
  return getDb() as unknown as AnyPgDb
}

export async function createAtlasKeyAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getCurrentUser()
  if (!user) return { error: "Not signed in." }
  const limits = planLimits(user.plan as Plan)

  const existing = await countActiveApiKeys(db(), user.id)
  if (existing >= limits.maxAtlasKeys) {
    return {
      error: `Your plan allows ${limits.maxAtlasKeys} active key${limits.maxAtlasKeys === 1 ? "" : "s"}. Upgrade to create more.`,
    }
  }

  const label = (formData.get("label") as string) || null
  const budgetRaw = formData.get("budgetUsdMonthly") as string | null
  let budget: number | null = null
  if (budgetRaw) {
    if (!limits.budgets) return { error: "Per-key budgets are a Pro feature." }
    const n = Number(budgetRaw)
    if (!Number.isFinite(n) || n <= 0) return { error: "Budget must be a positive number." }
    budget = n
  }

  const { raw } = await issueApiKey(db(), { userId: user.id, label, budgetUsdMonthly: budget })
  revalidatePath("/keys")
  return { success: true, rawKey: raw }
}

export async function revokeAtlasKeyAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser()
  if (!user) return
  const id = formData.get("id") as string
  if (id) await revokeApiKey(db(), user.id, id)
  revalidatePath("/keys")
}

export async function setBudgetAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getCurrentUser()
  if (!user) return { error: "Not signed in." }
  if (!planLimits(user.plan as Plan).budgets) return { error: "Per-key budgets are a Pro feature." }
  const id = formData.get("id") as string
  const raw = formData.get("budgetUsdMonthly") as string | null
  const budget = raw ? Number(raw) : null
  if (budget != null && (!Number.isFinite(budget) || budget <= 0)) {
    return { error: "Budget must be a positive number or empty to clear." }
  }
  await setApiKeyBudget(db(), user.id, id, budget)
  revalidatePath("/keys")
  return { success: true }
}

export async function addProviderKeyAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getCurrentUser()
  if (!user) return { error: "Not signed in." }
  const limits = planLimits(user.plan as Plan)
  const existing = await listCredentials(db(), user.id)
  if (existing.length >= limits.maxProviderKeys) {
    return { error: `Your plan allows ${limits.maxProviderKeys} provider keys. Upgrade for more.` }
  }
  const parsed = CreateCredentialSchema.safeParse({
    provider: formData.get("provider"),
    apiKey: formData.get("apiKey"),
    label: (formData.get("label") as string) || undefined,
  })
  if (!parsed.success) return { error: "Pick a provider and paste a valid API key." }

  await addCredential(db(), {
    userId: user.id,
    provider: parsed.data.provider,
    apiKey: parsed.data.apiKey,
    label: parsed.data.label ?? null,
  })
  revalidatePath("/providers")
  return { success: true }
}

export async function deleteProviderKeyAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser()
  if (!user) return
  const id = formData.get("id") as string
  if (id) await deleteCredential(db(), user.id, id)
  revalidatePath("/providers")
}
