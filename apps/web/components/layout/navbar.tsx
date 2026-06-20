import { getCurrentUser } from "@/lib/auth/user-session"
import Link from "next/link"

export async function Navbar() {
  const user = await getCurrentUser().catch(() => null)

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--color-rule)] bg-[var(--color-paper)]/90 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-6 px-4 sm:px-6">
        <Link href="/" className="flex items-baseline gap-2">
          <span className="font-display text-xl text-[var(--color-ink)] transition-colors hover:text-[var(--color-accent)]">
            Atlas
          </span>
          <span className="hidden font-mono text-[0.625rem] uppercase tracking-[0.14em] text-[var(--color-ink-faint)] lg:inline">
            LLM gateway
          </span>
        </Link>

        <nav className="ml-auto flex items-center gap-1">
          <Link href="/models" className="nav-link hidden sm:block">
            Models
          </Link>
          <Link href="/leaderboard" className="nav-link hidden sm:block">
            Leaderboard
          </Link>
          <Link href="/pricing" className="nav-link">
            Pricing
          </Link>
          {user ? (
            <Link
              href="/dashboard"
              className="ml-2 rounded-[var(--radius-md)] bg-[var(--color-ink)] px-4 py-1.5 text-sm font-semibold text-[var(--color-paper)] transition-opacity hover:opacity-85"
            >
              Dashboard
            </Link>
          ) : (
            <>
              <Link href="/login" className="nav-link">
                Sign in
              </Link>
              <Link
                href="/signup"
                className="ml-2 rounded-[var(--radius-md)] bg-[var(--color-ink)] px-4 py-1.5 text-sm font-semibold text-[var(--color-paper)] transition-opacity hover:opacity-85"
              >
                Sign up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  )
}
