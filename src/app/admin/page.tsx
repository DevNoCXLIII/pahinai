import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { requireRole } from "@/lib/session";

export const metadata = {
  title: "Administration",
};

export default async function AdminPage() {
  const session = await requireRole("admin");

  return (
    <AppShell user={session.user} nav={[{ href: "/admin", label: "Accounts" }]}>
      <PageHeader
        eyebrow="Administration"
        title="Accounts"
        description="Create and manage student, librarian, and administrator accounts."
      />

      <section className="mt-8 border border-line bg-surface p-6">
        <h2 className="font-display text-2xl text-ink">User directory</h2>
        <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
          The account directory and setup links are the next phase. The
          foundation is running: authentication, roles, and the database are
          connected.
        </p>
      </section>
    </AppShell>
  );
}
