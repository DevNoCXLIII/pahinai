import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { requireRole } from "@/lib/session";

export const metadata = {
  title: "My loans",
};

export default async function MyLoansPage() {
  const session = await requireRole("student");

  return (
    <AppShell
      user={session.user}
      nav={[
        { href: "/catalog", label: "Catalog" },
        { href: "/my-loans", label: "My loans" },
      ]}
    >
      <PageHeader
        eyebrow="Student portal"
        title="My loans"
        description="Current borrowing, due dates, and your reading history."
      />

      <section className="mt-8 border border-line bg-surface p-6">
        <h2 className="font-display text-2xl text-ink">
          Your loan record will appear here
        </h2>
        <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
          Current and past loans are part of the student phase. The role guard
          and database are connected.
        </p>
      </section>
    </AppShell>
  );
}
