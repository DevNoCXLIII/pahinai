import Link from "next/link";
import { notFound } from "next/navigation";
import {
  addCopiesAction,
  archiveBookAction,
  withdrawCopyAction,
} from "@/app/actions/staff";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { BookCover } from "@/components/staff/book-cover";
import { Button } from "@/components/ui/button";
import { ConfirmSubmit } from "@/components/ui/confirm-submit";
import { FormMessage } from "@/components/ui/form-message";
import { Select } from "@/components/ui/select";
import { StatusLabel } from "@/components/ui/status-label";
import { SubmitButton } from "@/components/ui/submit-button";
import { formatDate } from "@/lib/format";
import { STAFF_NAV } from "@/lib/nav";
import { requireRole } from "@/lib/session";
import { getBookWithCopies } from "@/server/catalog";

export const metadata = {
  title: "Book",
};

const notices: Record<string, string> = {
  created: "Book created. Print the copy labels before shelving.",
  "copies-added": "Copies added.",
  "copies-failed":
    "The book was created, but the copies could not be added. Add them below.",
  "copy-withdrawn": "Copy withdrawn from circulation.",
};

export default async function BookDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ bookId: string }>;
  searchParams: Promise<{ notice?: string; actionError?: string }>;
}) {
  const session = await requireRole("librarian");
  const { bookId } = await params;
  const { notice, actionError } = await searchParams;
  const book = await getBookWithCopies(bookId);

  if (!book) {
    notFound();
  }

  const counts = {
    available: book.copies.filter((copy) => copy.status === "available").length,
    onLoan: book.copies.filter((copy) => copy.status === "on_loan").length,
    lost: book.copies.filter((copy) => copy.status === "lost").length,
    damaged: book.copies.filter((copy) => copy.status === "damaged").length,
    withdrawn: book.copies.filter((copy) => copy.status === "withdrawn").length,
  };
  const noticeText = notice ? notices[notice] : undefined;

  return (
    <AppShell user={session.user} nav={STAFF_NAV}>
      <Link
        href="/staff/catalog"
        className="mb-5 inline-block text-xs text-muted underline decoration-line underline-offset-4 hover:text-ink"
      >
        Back to catalog
      </Link>

      <PageHeader
        eyebrow={book.archivedAt ? "Archived title" : "Catalog record"}
        title={book.title}
        description={
          book.authors.length > 0
            ? book.authors.join(", ")
            : "No author recorded"
        }
        actions={
          <>
            <Button asChild variant="secondary" size="sm">
              <Link href={`/staff/catalog/${book.id}/edit`}>Edit book</Link>
            </Button>
            <Button asChild variant="secondary" size="sm">
              <Link href={`/staff/catalog/${book.id}/labels`}>
                Print labels
              </Link>
            </Button>
          </>
        }
      />

      {noticeText ? (
        <FormMessage tone="success" className="mt-6">
          {noticeText}
        </FormMessage>
      ) : null}
      {actionError ? (
        <FormMessage className="mt-6">{actionError}</FormMessage>
      ) : null}

      <div className="mt-8 grid gap-10 lg:grid-cols-[180px_1fr]">
        <BookCover title={book.title} coverUrl={book.coverUrl} priority />

        <div>
          <dl className="grid gap-x-8 gap-y-4 border-y border-line py-5 text-sm sm:grid-cols-2">
            <Meta label="ISBN" value={book.isbn ?? "—"} mono />
            <Meta label="Publisher" value={book.publisher ?? "—"} />
            <Meta
              label="Published"
              value={book.publishedYear?.toString() ?? "—"}
            />
            <Meta
              label="Tags"
              value={book.tags.length > 0 ? book.tags.join(" · ") : "—"}
            />
            <Meta
              label="Availability"
              value={`${counts.available} available · ${counts.onLoan} on loan`}
            />
            <Meta
              label="Condition"
              value={`${counts.lost} lost · ${counts.damaged} damaged · ${counts.withdrawn} withdrawn`}
            />
          </dl>

          {book.description ? (
            <p className="mt-6 max-w-2xl text-sm leading-7 text-muted">
              {book.description}
            </p>
          ) : null}

          {!book.archivedAt ? (
            <div className="mt-8 flex flex-wrap items-end gap-4 border-t border-line pt-5">
              <form action={addCopiesAction} className="flex items-end gap-3">
                <input type="hidden" name="bookId" value={book.id} />
                <div>
                  <label
                    htmlFor="count"
                    className="mb-1.5 block text-xs font-medium text-muted"
                  >
                    Add copies
                  </label>
                  <Select
                    id="count"
                    name="count"
                    defaultValue="1"
                    className="w-24"
                  >
                    {Array.from({ length: 10 }, (_, index) => index + 1).map(
                      (count) => (
                        <option key={count} value={count}>
                          {count}
                        </option>
                      ),
                    )}
                  </Select>
                </div>
                <SubmitButton variant="secondary" size="sm">
                  Add copies
                </SubmitButton>
              </form>

              <form action={archiveBookAction}>
                <input type="hidden" name="bookId" value={book.id} />
                <ConfirmSubmit
                  label="Archive book"
                  confirmLabel="Confirm archive"
                  warning="Archiving hides the title from the catalog. Copies and loan history stay intact."
                />
              </form>
            </div>
          ) : (
            <p className="mt-8 border-t border-line pt-5 text-sm text-muted">
              This title is archived and cannot receive new copies. The loan
              history is intact.
            </p>
          )}
        </div>
      </div>

      <section className="mt-10">
        <h2 className="font-display text-2xl text-ink">Copies</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-line text-left text-[11px] uppercase tracking-[0.12em] text-muted">
                <th className="pb-2 pr-4 font-medium">Code</th>
                <th className="pb-2 pr-4 font-medium">Status</th>
                <th className="pb-2 pr-4 font-medium">Added</th>
                <th className="pb-2 font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {book.copies.map((copy) => (
                <tr key={copy.id} className="border-b border-line">
                  <td className="py-3 pr-4 font-mono text-xs text-ink">
                    {copy.code}
                  </td>
                  <td className="py-3 pr-4">
                    <CopyStatus status={copy.status} />
                  </td>
                  <td className="py-3 pr-4 text-xs text-muted">
                    {formatDate(copy.createdAt)}
                  </td>
                  <td className="py-3">
                    {copy.status === "available" ? (
                      <form action={withdrawCopyAction}>
                        <input type="hidden" name="copyId" value={copy.id} />
                        <input type="hidden" name="bookId" value={book.id} />
                        <SubmitButton variant="ghost" size="sm">
                          Withdraw
                        </SubmitButton>
                      </form>
                    ) : copy.status === "on_loan" ? (
                      <span className="text-xs text-muted">
                        Return before withdrawing
                      </span>
                    ) : copy.status === "lost" || copy.status === "damaged" ? (
                      <span className="text-xs text-muted">
                        Resolve from the loan record
                      </span>
                    ) : (
                      <span className="text-xs text-muted">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {book.copies.length === 0 ? (
          <p className="mt-4 text-sm text-muted">
            This title has no copies yet.
          </p>
        ) : null}
      </section>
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

function CopyStatus({ status }: { status: string }) {
  switch (status) {
    case "available":
      return <StatusLabel tone="success">Available</StatusLabel>;
    case "on_loan":
      return <StatusLabel tone="warning">On loan</StatusLabel>;
    case "lost":
      return <StatusLabel tone="danger">Lost</StatusLabel>;
    case "damaged":
      return <StatusLabel tone="danger">Damaged</StatusLabel>;
    default:
      return <StatusLabel>Withdrawn</StatusLabel>;
  }
}
