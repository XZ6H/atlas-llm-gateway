"use client"

import { type LoginFormState, loginAction } from "@/lib/actions/auth"
import { useActionState } from "react"

const initial: LoginFormState = {}

export function LoginForm({ redirectTo }: { redirectTo?: string | undefined }) {
  const [state, action, pending] = useActionState(
    async (prev: LoginFormState, formData: FormData) => loginAction(prev, formData),
    initial,
  )

  return (
    <form action={action} className="space-y-4">
      {redirectTo && <input type="hidden" name="redirect_to" value={redirectTo} />}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="password" className="text-sm font-medium text-[var(--color-ink)]">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="rounded-[var(--radius-md)] border border-[var(--color-rule)] bg-[var(--color-paper-raised)] px-3 py-2 text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)]/60"
        />
      </div>

      {state.error && (
        <div className="rounded-[var(--radius-md)] border border-[var(--color-accent)]/30 bg-[var(--color-accent)]/10 px-3 py-2 text-xs text-[var(--color-accent)]">
          {state.error}
        </div>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-[var(--radius-md)] bg-[var(--color-accent)] px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
      >
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  )
}
