import Link from "next/link";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { CopyBarcode } from "@/components/staff/copy-barcode";
import { PrintButton } from "@/components/ui/print-button";
import { STAFF_NAV } from "@/lib/nav";
import { requireRole } from "@/lib/session";
import { getBookWithCopies } from "@/server/catalog";

export const metadata = {
  title: "Copy labels",
};

export default async function CopyLabelsPage({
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

  const copies = book.copies.filter((copy) => copy.status !== "withdrawn");

  return (
    <AppShell user={session.user} nav={STAFF_NAV}>
      <div className="print:hidden">
        <Link
          href={`/staff/catalog/${book.id}`}
          className="mb-5 inline-block text-xs text-muted underline decoration-line underline-offset-4 hover:text-ink"
        >
          Back to book
        </Link>

        <PageHeader
          eyebrow="Catalog"
          title="Copy labels"
          description="Print on label stock or plain paper. Each code is a Code 128 barcode."
          actions={<PrintButton label="Print labels" />}
        />
      </div>

      <div className="hidden print:mb-5 print:block">
        <h1 className="font-display text-2xl">{book.title}</h1>
        <p className="text-sm">
          {copies.length} cop{copies.length === 1 ? "y" : "ies"} · Pahinai
          Library
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 print:mt-0 print:grid-cols-3 print:gap-3">
        {copies.map((copy) => (
          <div
            key={copy.id}
            className="print-label break-inside-avoid border border-line bg-paper px-3 pb-2 pt-3 text-center"
          >
            <p className="truncate font-display text-sm leading-tight text-ink">
              {book.title}
            </p>
            <div className="mt-1 flex justify-center text-ink">
              <CopyBarcode value={copy.code} />
            </div>
            <p className="mt-1 text-[9px] uppercase tracking-[0.14em] text-muted">
              Pahinai Library
            </p>
          </div>
        ))}
      </div>

      {copies.length === 0 ? (
        <p className="mt-6 text-sm text-muted">
          There are no active copies to label.
        </p>
      ) : null}
    </AppShell>
  );
}
