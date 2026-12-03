import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";
import { TableRowLink } from "@/components/ui/table-row-link";
import { STAFF_NAV } from "@/lib/nav";
import { requireRole } from "@/lib/session";
import { listCatalog } from "@/server/catalog";

export const metadata = {
  title: "Catalog",
};

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; notice?: string }>;
}) {
  const session = await requireRole("librarian");
  const { q, notice } = await searchParams;
  const books = await listCatalog(q);

  return (
    <AppShell user={session.user} nav={STAFF_NAV}>
      <PageHeader
        eyebrow="Librarian"
        title="Catalog"
        description="Titles and physical copies. Availability is counted from the copies, not a number on the title."
        actions={
          <Button asChild>
            <Link href="/staff/catalog/new">Add book</Link>
          </Button>
        }
      />

      {notice === "book-archived" ? (
        <FormMessage tone="success" className="mt-6">
          Book archived. Its loan history is intact.
        </FormMessage>
      ) : null}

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
            placeholder="Title, author, ISBN, or tag"
          />
        </div>
        <Button type="submit" variant="secondary">
          Search
        </Button>
        {q ? (
          <Link
            href="/staff/catalog"
            className="pb-2 text-xs text-muted underline decoration-line underline-offset-4 hover:text-ink"
          >
            Clear
          </Link>
        ) : null}
      </form>

      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-line text-left text-[11px] uppercase tracking-[0.12em] text-muted">
              <th className="pb-2 pr-4 font-medium">Title</th>
              <th className="pb-2 pr-4 font-medium">ISBN</th>
              <th className="pb-2 pr-4 font-medium">Availability</th>
              <th className="pb-2 font-medium">Tags</th>
            </tr>
          </thead>
          <tbody>
            {books.map((book) => (
              <tr key={book.id} className="border-b border-line align-top">
                <td className="py-3 pr-4">
                  <TableRowLink
                    href={`/staff/catalog/${book.id}`}
                    className="font-display text-base text-ink underline decoration-transparent underline-offset-4 hover:decoration-accent"
                  >
                    {book.title}
                  </TableRowLink>
                  <div className="mt-0.5 text-xs text-muted">
                    {book.authors.length > 0
                      ? book.authors.join(", ")
                      : "No author recorded"}
                  </div>
                </td>
                <td className="py-3 pr-4 font-mono text-xs text-muted">
                  {book.isbn ?? "—"}
                </td>
                <td className="py-3 pr-4">
                  <span className="tabular text-ink">
                    {book.availableCopies}
                  </span>
                  <span className="text-muted"> / {book.totalCopies}</span>
                  <div className="text-[10px] uppercase tracking-[0.12em] text-muted">
                    available / total
                  </div>
                </td>
                <td className="py-3 text-xs text-muted">
                  {book.tags.length > 0 ? book.tags.join(" · ") : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {books.length === 0 ? (
        <div className="mt-10 border-t border-line pt-6">
          <p className="font-display text-2xl text-ink">No books found</p>
          <p className="mt-2 text-sm text-muted">
            Adjust the search or add a book to the catalog.
          </p>
        </div>
      ) : null}
    </AppShell>
  );
}
