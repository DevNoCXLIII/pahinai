import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { LoanStatus } from "@/components/staff/loan-status";
import { TableRowLink } from "@/components/ui/table-row-link";
import { formatDateTime } from "@/lib/format";
import { STAFF_NAV } from "@/lib/nav";
import { requireRole } from "@/lib/session";
import { type LoanListFilter, listLoans } from "@/server/staff";

export const metadata = {
  title: "Loans",
};

const filters: Array<{ value: LoanListFilter; label: string }> = [
  { value: "active", label: "Active" },
  { value: "overdue", label: "Overdue" },
  { value: "returned", label: "Returned" },
  { value: "all", label: "All" },
];

export default async function LoansPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const session = await requireRole("librarian");
  const { filter: requested } = await searchParams;
  const filter = filters.some((item) => item.value === requested)
    ? (requested as LoanListFilter)
    : "active";
  const loans = await listLoans(filter);
  const now = new Date();

  return (
    <AppShell user={session.user} nav={STAFF_NAV}>
      <PageHeader
        eyebrow="Librarian"
        title="Loans"
        description="Active borrowing, overdue items, and the recent return record."
      />

      <nav aria-label="Loan filters" className="mt-6 flex flex-wrap gap-5">
        {filters.map((item) => {
          const active = filter === item.value;

          return (
            <Link
              key={item.value}
              href={`/staff/loans?filter=${item.value}`}
              aria-current={active ? "page" : undefined}
              className={
                active
                  ? "border-b-2 border-accent pb-0.5 text-sm text-ink"
                  : "border-b-2 border-transparent pb-0.5 text-sm text-muted hover:text-ink"
              }
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-line text-left text-[11px] uppercase tracking-[0.12em] text-muted">
              <th className="pb-2 pr-4 font-medium">Student</th>
              <th className="pb-2 pr-4 font-medium">Book</th>
              <th className="pb-2 pr-4 font-medium">Copy</th>
              <th className="pb-2 pr-4 font-medium">Due</th>
              <th className="pb-2 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {loans.map((loan) => {
              const overdue =
                loan.status === "active" &&
                loan.dueAt.getTime() < now.getTime();

              return (
                <tr key={loan.id} className="border-b border-line align-top">
                  <td className="py-3 pr-4">
                    <TableRowLink
                      href={`/staff/loans/${loan.id}`}
                      className="text-ink underline decoration-transparent underline-offset-4 hover:decoration-accent"
                    >
                      {loan.studentName}
                    </TableRowLink>
                    <div className="mt-0.5 text-xs text-muted">
                      {loan.studentNumber ?? loan.username}
                    </div>
                  </td>
                  <td className="py-3 pr-4 text-ink">{loan.bookTitle}</td>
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
                  <td className="py-3">
                    <LoanStatus status={loan.status} overdue={overdue} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {loans.length === 0 ? (
        <div className="mt-10 border-t border-line pt-6">
          <p className="font-display text-2xl text-ink">No loans here</p>
          <p className="mt-2 text-sm text-muted">
            Check out a copy from circulation or change the filter.
          </p>
        </div>
      ) : null}
    </AppShell>
  );
}
