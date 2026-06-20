"use client"

import { type AuthFormState, loginAction, signupAction } from "@/lib/actions/account"
import Link from "next/link"
import { useActionState } from "react"

const inputClass =
  "w-full rounded-[var(--radius-md)] border border-[var(--color-rule)] bg-[var(--color-paper-raised)] px-3 py-2.5 text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-rule-strong)] transition-colors"

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const action = mode === "signup" ? signupAction : loginAction
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(action, {})

  return (
    <div className="mx-auto max-w-sm px-4 py-20">
      <Link href="/" className="font-display text-xl text-[var(--color-ink)]">
        Atlas
      </Link>
      <h1 className="mt-8 font-display text-3xl text-[var(--color-ink)]">
        {mode === "signup" ? "Create your account" : "Sign in"}
      </h1>
      <p className="mt-2 text-sm text-[var(--color-ink-muted)]">
        {mode === "signup"
          ? "Start metering your LLM spend in minutes — bring your own provider keys."
          : "Welcome back."}
      </p>

      <form action={formAction} className="mt-8 flex flex-col gap-4">
        <label className="flex flex-col gap-1.5">
          <span className="section-label">Email</span>
          <input name="email" type="email" required autoComplete="email" className={inputClass} />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="section-label">Password</span>
          <input
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            className={inputClass}
          />
        </label>

        {state.error && <p className="text-sm text-[var(--color-accent)]">{state.error}</p>}

        <button
          type="submit"
          disabled={pending}
          className="mt-2 rounded-[var(--radius-md)] bg-[var(--color-ink)] px-5 py-2.5 text-sm font-semibold text-[var(--color-paper)] transition-opacity hover:opacity-85 disabled:opacity-50"
        >
          {pending ? "…" : mode === "signup" ? "Create account" : "Sign in"}
        </button>
      </form>

      <p className="mt-6 text-sm text-[var(--color-ink-muted)]">
        {mode === "signup" ? (
          <>
            Already have an account?{" "}
            <Link href="/login" className="text-[var(--color-accent)] hover:underline">
              Sign in
            </Link>
          </>
        ) : (
          <>
            No account?{" "}
            <Link href="/signup" className="text-[var(--color-accent)] hover:underline">
              Sign up
            </Link>
          </>
        )}
      </p>
    </div>
  )
}
