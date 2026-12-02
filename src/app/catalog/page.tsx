import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { requireRole } from "@/lib/session";

export const metadata = {
  title: "Catalog",
};

export default async function CatalogPage() {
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
        title="Catalog"
        description="Search the collection and see what is available on the shelf."
      />

      <section className="mt-8 border border-line bg-surface p-6">
        <h2 className="font-display text-2xl text-ink">
          The collection is being catalogued
        </h2>
        <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
          Browse, search, and book detail pages arrive in the student phase. The
          role guard and database are connected.
        </p>
      </section>
    </AppShell>
  );
}
