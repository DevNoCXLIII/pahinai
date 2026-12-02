import type { ReactNode } from "react";
import { Wordmark } from "@/components/wordmark";

type AuthShellProps = {
  title: string;
  intro?: string;
  children: ReactNode;
};

export function AuthShell({ title, intro, children }: AuthShellProps) {
  return (
    <main className="min-h-dvh bg-paper">
      <div className="mx-auto grid min-h-dvh max-w-6xl grid-cols-1 lg:grid-cols-[1.08fr_0.92fr]">
        <section className="hidden flex-col justify-between border-r border-line px-10 py-12 lg:flex">
          <Wordmark />

          <div className="max-w-md">
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">
              University Library
            </p>
            <h1 className="mt-5 font-display text-[3.35rem] leading-[1.02] text-ink">
              A catalogue,
              <br />
              kept in order.
            </h1>
            <p className="mt-6 max-w-sm text-sm leading-7 text-muted">
              Catalog, copies, and circulation for the university library.
              Students borrow; librarians keep the collection moving.
            </p>
          </div>

          <p className="text-xs text-muted">Pahinai · Asia/Manila</p>
        </section>

        <section className="flex flex-col justify-center px-6 py-12 sm:px-10">
          <div className="mx-auto w-full max-w-sm">
            <div className="mb-12 lg:hidden">
              <Wordmark />
            </div>

            <h2 className="font-display text-[2rem] leading-tight text-ink">
              {title}
            </h2>
            {intro ? (
              <p className="mt-2 text-sm leading-6 text-muted">{intro}</p>
            ) : null}

            <div className="mt-8">{children}</div>
          </div>
        </section>
      </div>
    </main>
  );
}
