import Link from "next/link";
import type { ReactNode } from "react";
import { logoutAction } from "@/app/actions/auth";
import { type NavItem, NavLinks } from "@/components/nav-links";
import { ThemeToggle } from "@/components/theme-toggle";
import { Wordmark } from "@/components/wordmark";
import { roleHome, roleLabel } from "@/lib/roles";
import { cn } from "@/lib/utils";

type AppShellProps = {
  user: { name: string; role?: string | null };
  nav: NavItem[];
  children: ReactNode;
};

export function AppShell({ user, nav, children }: AppShellProps) {
  const student = user.role === "student";
  const mobileAccountControl = student && "max-md:min-h-11 max-md:min-w-11";

  return (
    <div className="min-h-dvh bg-paper">
      <header
        className={cn(
          "border-b border-line print:hidden",
          student && "max-md:bg-surface",
        )}
      >
        <div
          className={cn(
            "mx-auto flex max-w-6xl flex-wrap items-center gap-x-7 gap-y-3 px-6 py-4",
            student &&
              "max-md:grid max-md:grid-cols-[minmax(0,1fr)_auto] max-md:gap-x-3 max-md:gap-y-0 max-md:pt-1 max-md:pb-0",
          )}
        >
          <Link
            href={roleHome(user.role)}
            className={cn(
              "shrink-0",
              student &&
                "max-md:flex max-md:min-h-11 max-md:items-center max-md:justify-self-start",
            )}
          >
            <Wordmark />
          </Link>

          <NavLinks items={nav} mobileTabs={student} />

          <div
            className={cn(
              "ml-auto flex items-center gap-5",
              student && "max-md:col-start-2 max-md:row-start-1 max-md:gap-2",
            )}
          >
            <div
              className={cn(
                "hidden text-right",
                student ? "md:block" : "sm:block",
              )}
            >
              <div className="text-sm text-ink">{user.name}</div>
              <div className="text-[10px] uppercase tracking-[0.14em] text-muted">
                {roleLabel(user.role)}
              </div>
            </div>
            <ThemeToggle className={cn(mobileAccountControl)} />
            <form action={logoutAction}>
              <button
                type="submit"
                className={cn(
                  "text-xs text-muted underline decoration-line underline-offset-4 transition-colors hover:text-ink",
                  mobileAccountControl,
                )}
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
