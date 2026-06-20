import type { Plan } from "@/lib/schemas/account"

export type PlanLimits = {
  /** logged requests per calendar month; Infinity = unlimited */
  monthlyRequests: number
  retentionDays: number
  maxAtlasKeys: number
  maxProviderKeys: number
  /** per-key spend caps available */
  budgets: boolean
  /** cheaper-model recommendations available */
  recommendations: boolean
}

export const PLANS: Record<Plan, PlanLimits> = {
  free: {
    monthlyRequests: 10_000,
    retentionDays: 7,
    maxAtlasKeys: 1,
    maxProviderKeys: 3,
    budgets: false,
    recommendations: false,
  },
  pro: {
    monthlyRequests: Number.POSITIVE_INFINITY,
    retentionDays: 30,
    maxAtlasKeys: 10,
    maxProviderKeys: 25,
    budgets: true,
    recommendations: true,
  },
  team: {
    monthlyRequests: Number.POSITIVE_INFINITY,
    retentionDays: 90,
    maxAtlasKeys: Number.POSITIVE_INFINITY,
    maxProviderKeys: Number.POSITIVE_INFINITY,
    budgets: true,
    recommendations: true,
  },
}

export const PRO_PRICE_USD = 29

export function planLimits(plan: Plan): PlanLimits {
  return PLANS[plan] ?? PLANS.free
}
