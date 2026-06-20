import { logoutAction } from "@/lib/actions/account"
import { getCurrentUser } from "@/lib/auth/user-session"
import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"

export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s · Atlas" },
  robots: { index: false, follow: false },
}

const NAV = [
  { href: "/dashboard", label: "Overview" },
  { href: "/usage", label: "Usage" },
  { href: "/keys", label: "API Keys" },
  { href: "/providers", label: "Provider Keys" },
] as const

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser()
  if (!user) redirect("/login")

  return (
    <div className="min-h-screen bg-[var(--color-paper)]">
      <header className="border-b border-[var(--color-rule)] bg-[var(--color-paper-raised)]">
        <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3 sm:px-6">
          <Link href="/dashboard" className="font-display text-lg text-[var(--color-ink)]">
            Atlas
          </Link>
          <nav className="flex items-center gap-1">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="nav-link">
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-4">
            <span className="hidden font-mono text-xs text-[var(--color-ink-faint)] sm:inline">
              {user.email}
            </span>
            <span
              className={`rounded-[var(--radius-sm)] px-2 py-0.5 font-mono text-[0.625rem] uppercase tracking-wider ${
                user.plan === "free"
                  ? "bg-[var(--color-paper-sunken)] text-[var(--color-ink-muted)]"
                  : "bg-[var(--color-ink)] text-[var(--color-paper)]"
              }`}
            >
              {user.plan}
            </span>
            <form action={logoutAction}>
              <button
                type="submit"
                className="text-sm text-[var(--color-ink-muted)] transition-colors hover:text-[var(--color-ink)]"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  )
}
