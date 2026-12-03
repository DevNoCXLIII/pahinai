import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { LoanStatus } from "@/components/staff/loan-status";
import { Stat } from "@/components/ui/stat";
import { TableRowLink } from "@/components/ui/table-row-link";
import { db } from "@/db";
import { isOverdue, MAX_ACTIVE_LOANS } from "@/domain/borrowing";
import { formatDateTime } from "@/lib/format";
import { STUDENT_NAV } from "@/lib/nav";
import { requireRole } from "@/lib/session";
import { getStudentLoanHistory, loadBorrowingState } from "@/server/students";

export const metadata = {
  title: "My loans",
};

export default async function MyLoansPage() {
  const session = await requireRole("student");
  const [history, borrowingState] = await Promise.all([
    getStudentLoanHistory(session.user.id),
    loadBorrowingState(db, session.user.id, new Date()),
  ]);

  const activeLoans = history.filter((loan) => loan.status === "active");
  const pastLoans = history.filter((loan) => loan.status !== "active");
  const now = new Date();

  return (
    <AppShell user={session.user} nav={STUDENT_NAV}>
      <PageHeader
        eyebrow="Student portal"
        title="My loans"
        description={`You may hold up to ${MAX_ACTIVE_LOANS} active loans. Librarians handle renewals at the desk.`}
      />

      {borrowingState.overdueLoanCount > 0 ||
      borrowingState.unresolvedLoanCount > 0 ? (
        <div className="mt-6 border-l-2 border-warning bg-surface px-4 py-3 text-sm leading-6 text-warning">
          {borrowingState.overdueLoanCount > 0
            ? "You have an overdue loan. New borrowing is blocked until it is returned."
            : "You have an unresolved lost or damaged copy. New borrowing is blocked until a librarian resolves the case."}
        </div>
      ) : null}

      <dl className="mt-8 grid grid-cols-3 gap-6 border-y border-line py-5">
        <Stat label="Active loans" value={borrowingState.activeLoanCount} />
        <Stat label="Overdue" value={borrowingState.overdueLoanCount} />
        <Stat label="Unresolved" value={borrowingState.unresolvedLoanCount} />
      </dl>

      <section className="mt-10">
        <h2 className="font-display text-2xl text-ink">Current loans</h2>

        {activeLoans.length === 0 ? (
          <p className="mt-3 border-t border-line pt-4 text-sm text-muted">
            No active loans. Browse the{" "}
            <Link
              href="/catalog"
              className="text-accent underline decoration-line underline-offset-4"
            >
              catalog
            </Link>{" "}
            and visit the circulation desk to borrow.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-line text-left text-[11px] uppercase tracking-[0.12em] text-muted">
                  <th className="pb-2 pr-4 font-medium">Book</th>
                  <th className="pb-2 pr-4 font-medium">Copy</th>
                  <th className="pb-2 pr-4 font-medium">Due</th>
                  <th className="pb-2 pr-4 font-medium">Renewals</th>
                  <th className="pb-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {activeLoans.map((loan) => {
                  const overdue = isOverdue(loan.dueAt, now);

                  return (
                    <tr key={loan.id} className="border-b border-line">
                      <td className="py-3 pr-4">
                        <TableRowLink
                          href={`/catalog/${loan.bookId}`}
                          className="text-ink underline decoration-transparent underline-offset-4 hover:decoration-accent"
                        >
                          {loan.bookTitle}
                        </TableRowLink>
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs text-muted">
                        {loan.copyCode}
                      </td>
                      <td
                        className={
                          overdue
                            ? "py-3 pr-4 text-xs text-warning"
                            : "py-3 pr-4 text-xs text-muted"
                        }
                      >
                        {formatDateTime(loan.dueAt)}
                      </td>
                      <td className="py-3 pr-4 tabular text-xs text-muted">
                        {loan.renewalCount}
                      </td>
                      <td className="py-3">
                        <LoanStatus status={loan.status} overdue={overdue} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="mt-10">
        <h2 className="font-display text-2xl text-ink">Reading history</h2>

        {pastLoans.length === 0 ? (
          <p className="mt-3 border-t border-line pt-4 text-sm text-muted">
            No completed loans yet.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-line text-left text-[11px] uppercase tracking-[0.12em] text-muted">
                  <th className="pb-2 pr-4 font-medium">Book</th>
                  <th className="pb-2 pr-4 font-medium">Copy</th>
                  <th className="pb-2 pr-4 font-medium">Borrowed</th>
                  <th className="pb-2 font-medium">Closed</th>
                </tr>
              </thead>
              <tbody>
                {pastLoans.slice(0, 30).map((loan) => (
                  <tr key={loan.id} className="border-b border-line">
                    <td className="py-3 pr-4">
                      <TableRowLink
                        href={`/catalog/${loan.bookId}`}
                        className="text-ink underline decoration-transparent underline-offset-4 hover:decoration-accent"
                      >
                        {loan.bookTitle}
                      </TableRowLink>
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs text-muted">
                      {loan.copyCode}
                    </td>
                    <td className="py-3 pr-4 text-xs text-muted">
                      {formatDateTime(loan.checkedOutAt)}
                    </td>
                    <td className="py-3 text-xs text-muted">
                      {loan.returnedAt
                        ? formatDateTime(loan.returnedAt)
                        : loan.status === "lost" || loan.status === "damaged"
                          ? "Resolved case"
                          : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </AppShell>
  );
}
