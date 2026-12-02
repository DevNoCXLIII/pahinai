import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { BookForm } from "@/components/staff/book-form";
import { STAFF_NAV } from "@/lib/nav";
import { requireRole } from "@/lib/session";

export const metadata = {
  title: "Add book",
};

export default async function NewBookPage() {
  const session = await requireRole("librarian");

  return (
    <AppShell user={session.user} nav={STAFF_NAV}>
      <Link
        href="/staff/catalog"
        className="mb-5 inline-block text-xs text-muted underline decoration-line underline-offset-4 hover:text-ink"
      >
        Back to catalog
      </Link>

      <PageHeader
        eyebrow="Catalog"
        title="Add book"
        description="Create one title and its first physical copies. The ISBN lookup is a starting point, not a source of truth."
      />

      <div className="mt-8 max-w-3xl">
        <BookForm mode="create" />
      </div>
    </AppShell>
  );
}
