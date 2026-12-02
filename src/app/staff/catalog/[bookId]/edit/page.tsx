import Link from "next/link";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { BookForm } from "@/components/staff/book-form";
import { STAFF_NAV } from "@/lib/nav";
import { requireRole } from "@/lib/session";
import { getBookWithCopies } from "@/server/catalog";

export const metadata = {
  title: "Edit book",
};

export default async function EditBookPage({
  params,
}: {
  params: Promise<{ bookId: string }>;
}) {
  const session = await requireRole("librarian");
  const { bookId } = await params;
  const book = await getBookWithCopies(bookId);

  if (!book) {
    notFound();
  }

  return (
    <AppShell user={session.user} nav={STAFF_NAV}>
      <Link
        href={`/staff/catalog/${book.id}`}
        className="mb-5 inline-block text-xs text-muted underline decoration-line underline-offset-4 hover:text-ink"
      >
        Back to book
      </Link>

      <PageHeader
        eyebrow="Catalog"
        title="Edit book"
        description="Title metadata only. Copies are managed from the book record."
      />

      <div className="mt-8 max-w-3xl">
        <BookForm mode="edit" book={book} />
      </div>
    </AppShell>
  );
}
