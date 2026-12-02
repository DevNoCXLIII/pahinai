import Link from "next/link";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { BookCover } from "@/components/staff/book-cover";
import { Button } from "@/components/ui/button";
import { StatusLabel } from "@/components/ui/status-label";
import { STUDENT_NAV } from "@/lib/nav";
import { requireRole } from "@/lib/session";
import { getBookWithCopies } from "@/server/catalog";

export const metadata = {
  title: "Book",
};

export default async function StudentBookPage({
  params,
}: {
  params: Promise<{ bookId: string }>;
}) {
  const session = await requireRole("student");
  const { bookId } = await params;
  const book = await getBookWithCopies(bookId);

  if (!book || book.archivedAt) {
    notFound();
  }

  const activeCopies = book.copies.filter(
    (copy) => copy.status !== "withdrawn",
  );
  const available = activeCopies.filter(
    (copy) => copy.status === "available",
  ).length;
  const onLoan = activeCopies.filter(
    (copy) => copy.status === "on_loan",
  ).length;

  return (
    <AppShell user={session.user} nav={STUDENT_NAV}>
      <Link
        href="/catalog"
        className="mb-5 inline-block text-xs text-muted underline decoration-line underline-offset-4 hover:text-ink"
      >
        Back to catalog
      </Link>

      <PageHeader
        eyebrow="Catalog"
        title={book.title}
        description={
          book.authors.length > 0
            ? book.authors.join(", ")
            : "No author recorded"
        }
        actions={
          <Button asChild variant="secondary" size="sm">
            <Link href="/catalog">Browse more</Link>
          </Button>
        }
      />

      <div className="mt-8 grid gap-10 lg:grid-cols-[200px_1fr]">
        <BookCover title={book.title} coverUrl={book.coverUrl} priority />

        <div>
          <div className="flex flex-wrap items-center gap-3 border-y border-line py-4">
            {activeCopies.length === 0 ? (
              <StatusLabel>Not yet available</StatusLabel>
            ) : available > 0 ? (
              <StatusLabel tone="success">Available</StatusLabel>
            ) : (
              <StatusLabel tone="warning">All copies on loan</StatusLabel>
            )}
            <p className="text-sm text-muted">
              {activeCopies.length === 0 ? (
                "No copies are in circulation yet."
              ) : (
                <>
                  <span className="tabular text-ink">{available}</span> of{" "}
                  {activeCopies.length} cop
                  {activeCopies.length === 1 ? "y" : "ies"} available
                  {onLoan > 0 ? ` · ${onLoan} on loan` : ""}
                </>
              )}
            </p>
          </div>

          <dl className="mt-5 grid gap-x-8 gap-y-4 text-sm sm:grid-cols-2">
            <Meta label="ISBN" value={book.isbn ?? "—"} mono />
            <Meta label="Publisher" value={book.publisher ?? "—"} />
            <Meta
              label="Published"
              value={book.publishedYear?.toString() ?? "—"}
            />
            <Meta
              label="Subjects"
              value={book.tags.length > 0 ? book.tags.join(" · ") : "—"}
            />
          </dl>

          {book.description ? (
            <p className="mt-6 max-w-2xl text-sm leading-7 text-muted">
              {book.description}
            </p>
          ) : null}

          <p className="mt-8 max-w-xl border-t border-line pt-5 text-sm leading-6 text-muted">
            Borrowing happens at the circulation desk. Bring your student number
            and ask a librarian to check out an available copy.
          </p>
        </div>
      </div>
    </AppShell>
  );
}

function Meta({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div>
      <dt className="text-[10px] uppercase tracking-[0.14em] text-muted">
        {label}
      </dt>
      <dd
        className={mono ? "mt-1 font-mono text-xs text-ink" : "mt-1 text-ink"}
      >
        {value}
      </dd>
    </div>
  );
}
