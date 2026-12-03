import Link from "next/link";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { LoanStatus } from "@/components/staff/loan-status";
import { Button } from "@/components/ui/button";
import { Stat } from "@/components/ui/stat";
import { StatusLabel } from "@/components/ui/status-label";
import { TableRowLink } from "@/components/ui/table-row-link";
import { isOverdue } from "@/domain/borrowing";
import { formatDateTime } from "@/lib/format";
import { STAFF_NAV } from "@/lib/nav";
import { requireRole } from "@/lib/session";
import { getStudentDetail } from "@/server/staff";

export const metadata = {
  title: "Student",
};

export default async function StudentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireRole("librarian");
  const { id } = await params;
  const detail = await getStudentDetail(id);

  if (!detail) {
    notFound();
  }

  const { account, borrowingState, history } = detail;
  const now = new Date();
  const activeLoans = history.filter((loan) => loan.status === "active");
  const pastLoans = history.filter((loan) => loan.status !== "active");
  const blocked =
    account.accountState === "deactivated" ||
    borrowingState.overdueLoanCount > 0 ||
    borrowingState.unresolvedLoanCount > 0;

  return (
    <AppShell user={session.user} nav={STAFF_NAV}>
      <Link
        href="/staff/students"
        className="mb-5 inline-block text-xs text-muted underline decoration-line underline-offset-4 hover:text-ink"
      >
        Back to students
      </Link>

      <PageHeader
        eyebrow="Student record"
        title={account.name}
        description={`${account.displayUsername ?? account.username ?? "—"} · ${account.program ?? "No program"}${account.yearLevel ? ` · Year ${account.yearLevel}` : ""}`}
        actions={
          <Button asChild variant="secondary" size="sm">
            <Link href="/staff/circulation">Open circulation</Link>
          </Button>
        }
      />

      {blocked ? (
        <div className="mt-6 border-l-2 border-warning bg-surface px-4 py-3 text-sm leading-6 text-warning">
          {account.accountState === "deactivated"
            ? "This account is deactivated. New loans are blocked."
            : borrowingState.overdueLoanCount > 0
              ? "This student has an overdue loan. New loans are blocked until it is returned."
              : "This student has an unresolved lost or damaged copy. New loans are blocked until the case is resolved."}
        </div>
      ) : null}

      <dl className="mt-8 grid grid-cols-2 gap-6 border-y border-line py-5 sm:grid-cols-4">
        <Stat label="Active loans" value={borrowingState.activeLoanCount} />
        <Stat label="Overdue" value={borrowingState.overdueLoanCount} />
        <Stat label="Unresolved" value={borrowingState.unresolvedLoanCount} />
        <div>
          <dt className="text-[10px] uppercase tracking-[0.14em] text-muted">
            Account
          </dt>
          <dd className="mt-2">
            <StatusLabel
              tone={
                account.accountState === "deactivated" ? "danger" : "success"
              }
            >
              {account.accountState === "deactivated"
                ? "Deactivated"
                : "Active"}
            </StatusLabel>
          </dd>
        </div>
      </dl>

      <div className="mt-6 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
        <Meta label="Email" value={account.email} />
        <Meta
          label="Program"
          value={
            account.program
              ? `${account.program} · Year ${account.yearLevel ?? "—"}${account.section ? ` · ${account.section}` : ""}`
              : "—"
          }
        />
      </div>

      <section className="mt-10">
        <h2 className="font-display text-2xl text-ink">Current loans</h2>

        {activeLoans.length === 0 ? (
          <p className="mt-3 border-t border-line pt-4 text-sm text-muted">
            No active loans.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-sm">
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
                          href={`/staff/loans/${loan.id}`}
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
            <table className="w-full min-w-[680px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-line text-left text-[11px] uppercase tracking-[0.12em] text-muted">
                  <th className="pb-2 pr-4 font-medium">Book</th>
                  <th className="pb-2 pr-4 font-medium">Copy</th>
                  <th className="pb-2 pr-4 font-medium">Checked out</th>
                  <th className="pb-2 font-medium">Closed</th>
                </tr>
              </thead>
              <tbody>
                {pastLoans.slice(0, 20).map((loan) => (
                  <tr key={loan.id} className="border-b border-line">
                    <td className="py-3 pr-4">
                      <TableRowLink
                        href={`/staff/loans/${loan.id}`}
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

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[10px] uppercase tracking-[0.14em] text-muted">
        {label}
      </dt>
      <dd className="mt-1 text-ink">{value}</dd>
    </div>
  );
}
