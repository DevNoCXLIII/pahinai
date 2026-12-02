import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { requireRole } from "@/lib/session";

export const metadata = {
  title: "Circulation desk",
};

export default async function StaffPage() {
  const session = await requireRole("librarian");

  return (
    <AppShell
      user={session.user}
      nav={[{ href: "/staff", label: "Circulation" }]}
    >
      <PageHeader
        eyebrow="Librarian"
        title="Circulation desk"
        description="Catalog, copies, checkout, returns, and the overdue list."
      />

      <section className="mt-8 border border-line bg-surface p-6">
        <h2 className="font-display text-2xl text-ink">The desk is ready</h2>
        <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
          Catalog management, barcode checkout, returns, and renewals arrive in
          the next phase. The role guard and database are connected.
        </p>
      </section>
    </AppShell>
  );
}
