import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { BookCover } from "@/components/staff/book-cover";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusLabel } from "@/components/ui/status-label";
import { STUDENT_NAV } from "@/lib/nav";
import { requireRole } from "@/lib/session";
import { listCatalog } from "@/server/catalog";

export const metadata = {
  title: "Catalog",
};

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const session = await requireRole("student");
  const { q } = await searchParams;
  const books = await listCatalog(q);

  return (
    <AppShell user={session.user} nav={STUDENT_NAV}>
      <PageHeader
        eyebrow="Student portal"
        title="Catalog"
        description="Search the collection. Availability is shown by copy, so a title with no available copies is still in the library."
      />

      <form method="get" className="mt-8 flex flex-wrap items-end gap-3">
        <div className="w-full max-w-md">
          <label
            htmlFor="q"
            className="mb-1.5 block text-xs font-medium text-muted"
          >
            Search
          </label>
          <Input
            id="q"
            name="q"
            defaultValue={q ?? ""}
            placeholder="Title, author, ISBN, or subject"
          />
        </div>
        <Button type="submit" variant="secondary">
          Search
        </Button>
        {q ? (
          <Link
            href="/catalog"
            className="pb-2 text-xs text-muted underline decoration-line underline-offset-4 hover:text-ink"
          >
            Clear
          </Link>
        ) : null}
      </form>

      <div className="mt-8 divide-y divide-line border-y border-line">
        {books.map((book) => (
          <Link
            key={book.id}
            href={`/catalog/${book.id}`}
            className="group flex gap-4 py-5 transition-colors hover:bg-surface/60 sm:gap-5"
          >
            <BookCover
              title={book.title}
              coverUrl={book.coverUrl}
              className="w-16 shrink-0"
            />

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <h2 className="font-display text-xl leading-tight text-ink group-hover:text-accent">
                  {book.title}
                </h2>
                <Availability
                  available={book.availableCopies}
                  total={book.totalCopies}
                />
              </div>

              <p className="mt-1 text-sm text-muted">
                {book.authors.length > 0
                  ? book.authors.join(", ")
                  : "No author recorded"}
              </p>

              {book.tags.length > 0 ? (
                <p className="mt-2 text-xs text-muted">
                  {book.tags.join(" · ")}
                </p>
              ) : null}

              <p className="mt-2 text-xs text-muted">
                <span className="tabular text-ink">{book.availableCopies}</span>{" "}
                of {book.totalCopies} cop{book.totalCopies === 1 ? "y" : "ies"}{" "}
                available
              </p>
            </div>
          </Link>
        ))}
      </div>

      {books.length === 0 ? (
        <div className="mt-10 border-t border-line pt-6">
          <p className="font-display text-2xl text-ink">No books found</p>
          <p className="mt-2 text-sm text-muted">
            Try a different title, author, or subject.
          </p>
        </div>
      ) : null}
    </AppShell>
  );
}

function Availability({
  available,
  total,
}: {
  available: number;
  total: number;
}) {
  if (available > 0) {
    return <StatusLabel tone="success">Available</StatusLabel>;
  }

  if (total > 0) {
    return <StatusLabel tone="warning">All copies on loan</StatusLabel>;
  }

  return <StatusLabel>Not yet available</StatusLabel>;
}
