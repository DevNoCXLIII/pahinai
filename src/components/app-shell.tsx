import Link from "next/link";
import type { ReactNode } from "react";
import { logoutAction } from "@/app/actions/auth";
import { type NavItem, NavLinks } from "@/components/nav-links";
import { ThemeToggle } from "@/components/theme-toggle";
import { Wordmark } from "@/components/wordmark";
import { roleHome, roleLabel } from "@/lib/roles";

type AppShellProps = {
  user: { name: string; role?: string | null };
  nav: NavItem[];
  children: ReactNode;
};

export function AppShell({ user, nav, children }: AppShellProps) {
  return (
    <div className="min-h-dvh bg-paper">
      <header className="border-b border-line print:hidden">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-7 gap-y-3 px-6 py-4">
          <Link href={roleHome(user.role)} className="shrink-0">
            <Wordmark />
          </Link>

          <NavLinks items={nav} />

          <div className="ml-auto flex items-center gap-5">
            <div className="hidden text-right sm:block">
              <div className="text-sm text-ink">{user.name}</div>
              <div className="text-[10px] uppercase tracking-[0.14em] text-muted">
                {roleLabel(user.role)}
              </div>
            </div>
            <ThemeToggle />
            <form action={logoutAction}>
              <button
                type="submit"
                className="text-xs text-muted underline decoration-line underline-offset-4 transition-colors hover:text-ink"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-6 py-10 print:max-w-none print:p-0">
        {children}
      </main>

      <footer className="mx-auto max-w-6xl px-6 pb-10 text-xs text-muted print:hidden">
        Pahinai · Asia/Manila
      </footer>
    </div>
  );
}
