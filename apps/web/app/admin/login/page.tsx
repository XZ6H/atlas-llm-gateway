import type { Metadata } from "next"
import { LoginForm } from "./login-form"

export const metadata: Metadata = {
  title: "Admin Login",
  robots: { index: false, follow: false },
}

type PageProps = {
  searchParams: Promise<{ redirect_to?: string }>
}

export default async function LoginPage({ searchParams }: PageProps) {
  const { redirect_to } = await searchParams

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--color-paper)] px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="font-display text-2xl text-[var(--color-ink)] mb-1">Admin Login</h1>
          <p className="text-xs text-[var(--color-ink-muted)]">Model Atlas internal CMS</p>
        </div>
        <LoginForm redirectTo={redirect_to} />
      </div>
    </div>
  )
}
