import { formatInTimeZone } from "date-fns-tz";
import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { CheckoutForm } from "@/components/staff/checkout-form";
import { ReturnForm } from "@/components/staff/return-form";
import { Button } from "@/components/ui/button";
import { FormMessage } from "@/components/ui/form-message";
import { calculateDueAt, LIBRARY_TIME_ZONE } from "@/domain/borrowing";
import { formatDateTime } from "@/lib/format";
import { STAFF_NAV } from "@/lib/nav";
import { requireRole } from "@/lib/session";
import { getLoanDetails } from "@/server/circulation";

export const metadata = {
  title: "Circulation",
};

export default async function CirculationPage({
  searchParams,
}: {
  searchParams: Promise<{
    notice?: string;
    loan?: string;
    copy?: string;
    title?: string;
  }>;
}) {
  const session = await requireRole("librarian");
  const { notice, loan: loanId, copy, title } = await searchParams;
  const checkedOutLoan =
    notice === "checked-out" && loanId ? await getLoanDetails(loanId) : null;
  const now = new Date();

  return (
    <AppShell user={session.user} nav={STAFF_NAV}>
      <PageHeader
        eyebrow="Librarian"
        title="Circulation"
        description="Search or scan to check out and return copies."
        actions={
          <Button asChild variant="secondary">
            <Link href="/staff/students">Find a student</Link>
          </Button>
        }
      />

      {notice === "checked-out" && checkedOutLoan ? (
        <section className="mt-6 border-l-2 border-success bg-surface px-4 py-4">
          <FormMessage tone="success">
            Checked out to {checkedOutLoan.studentName}. Due{" "}
            {formatDateTime(checkedOutLoan.dueAt)}.
          </FormMessage>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
            <span className="text-ink">
              {checkedOutLoan.bookTitle} · {checkedOutLoan.copyCode}
            </span>
            <Button asChild variant="secondary" size="sm">
              <Link href={`/staff/loans/${checkedOutLoan.id}/slip`}>
                Print due slip
              </Link>
            </Button>
            <Link
              href={`/staff/loans/${checkedOutLoan.id}`}
              className="text-xs text-muted underline decoration-line underline-offset-4 hover:text-ink"
            >
              Open loan record
            </Link>
          </div>
        </section>
      ) : null}

      {notice === "returned" ? (
        <section className="mt-6 border-l-2 border-success bg-surface px-4 py-4">
          <FormMessage tone="success">
            {copy ? `${copy} returned.` : "Copy returned."}
            {title ? ` ${title} is back on the shelf.` : ""}
          </FormMessage>
        </section>
      ) : null}

      <div className="mt-8 grid gap-10 lg:grid-cols-2">
        <section>
          <h2 className="font-display text-2xl text-ink">Check out</h2>
          <p className="mt-1 max-w-md text-sm leading-6 text-muted">
            The copy must be available. The student must be active, under the
            three-book limit, and clear of overdue or unresolved loans.
          </p>
          <div className="mt-6 max-w-md">
            <CheckoutForm
              key={checkedOutLoan?.id}
              defaultDueDate={formatInTimeZone(
                calculateDueAt(now),
                LIBRARY_TIME_ZONE,
                "yyyy-MM-dd",
              )}
              earliestDueDate={formatInTimeZone(
                now,
                LIBRARY_TIME_ZONE,
                "yyyy-MM-dd",
              )}
            />
          </div>
        </section>

        <section className="lg:border-l lg:border-line lg:pl-10">
          <h2 className="font-display text-2xl text-ink">Return</h2>
          <p className="mt-1 max-w-md text-sm leading-6 text-muted">
            Returning closes the active loan and makes the copy available
            immediately.
          </p>
          <div className="mt-6 max-w-md">
            <ReturnForm key={notice === "returned" ? loanId : undefined} />
          </div>
        </section>
      </div>

      <div className="mt-10 border-t border-line pt-6 text-sm text-muted">
        <p className="max-w-2xl leading-6">
          Handle lost and damaged copies from the loan record.
        </p>
      </div>
    </AppShell>
  );
}
