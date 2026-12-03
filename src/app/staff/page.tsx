import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Stat } from "@/components/ui/stat";
import { TableRowLink } from "@/components/ui/table-row-link";
import { formatDateTime } from "@/lib/format";
import { STAFF_NAV } from "@/lib/nav";
import { requireRole } from "@/lib/session";
import { getStaffDashboard } from "@/server/staff";

export const metadata = {
  title: "Circulation desk",
};

export default async function StaffPage() {
  const session = await requireRole("librarian");
  const dashboard = await getStaffDashboard();

  return (
    <AppShell user={session.user} nav={STAFF_NAV}>
      <PageHeader
        eyebrow="Librarian"
        title="Circulation desk"
        description="The collection, the loans, and the work of keeping both in order."
        actions={
          <Button asChild>
            <Link href="/staff/circulation">Open circulation</Link>
          </Button>
        }
      />

      <dl className="mt-8 grid grid-cols-2 gap-6 border-y border-line py-5 sm:grid-cols-4">
        <Stat label="Titles" value={dashboard.books} />
        <Stat label="Copies" value={dashboard.copies} />
        <Stat label="On loan" value={dashboard.onLoan} />
        <Stat label="Overdue" value={dashboard.overdue} />
      </dl>

      <div className="mt-8 grid gap-6 border-b border-line pb-6 sm:grid-cols-3">
        <QuickAction
          href="/staff/circulation"
          label="Desk"
          title="Check out or return"
          description="Barcode-first, with the three-book limit and borrowing blocks enforced."
        />
        <QuickAction
          href="/staff/catalog/new"
          label="Catalog"
          title="Add a book"
          description="Look up an ISBN, review the record, and add physical copies."
        />
        <QuickAction
          href="/staff/students"
          label="Borrowers"
          title="Find a student"
          description="Check active loans, overdue items, and unresolved cases."
        />
      </div>

      <section className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl text-ink">Overdue</h2>
            <p className="mt-1 text-sm text-muted">
              Returned copies clear themselves; unresolved cases need a
              librarian.
            </p>
          </div>
          <Link
            href="/staff/loans?filter=overdue"
            className="text-xs text-muted underline decoration-line underline-offset-4 hover:text-ink"
          >
            View all overdue
          </Link>
        </div>

        {dashboard.overdueLoans.length === 0 ? (
          <p className="mt-5 border-t border-line pt-5 text-sm text-muted">
            No overdue loans. The shelf is in order.
          </p>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-line text-left text-[11px] uppercase tracking-[0.12em] text-muted">
                  <th className="pb-2 pr-4 font-medium">Student</th>
                  <th className="pb-2 pr-4 font-medium">Book</th>
                  <th className="pb-2 pr-4 font-medium">Copy</th>
                  <th className="pb-2 font-medium">Due</th>
                </tr>
              </thead>
              <tbody>
                {dashboard.overdueLoans.slice(0, 8).map((loan) => (
                  <tr key={loan.id} className="border-b border-line">
                    <td className="py-3 pr-4">
                      <TableRowLink
                        href={`/staff/loans/${loan.id}`}
                        className="text-ink underline decoration-transparent underline-offset-4 hover:decoration-accent"
                      >
                        {loan.studentName}
                      </TableRowLink>
                      <div className="text-xs text-muted">
                        {loan.studentNumber ?? loan.username}
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-ink">{loan.bookTitle}</td>
                    <td className="py-3 pr-4 font-mono text-xs text-muted">
                      {loan.copyCode}
                    </td>
                    <td className="py-3 text-xs text-warning">
                      {formatDateTime(loan.dueAt)}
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

function QuickAction({
  href,
  label,
  title,
  description,
}: {
  href: string;
  label: string;
  title: string;
  description: string;
}) {
  return (
    <Link href={href} className="group block">
      <span className="text-[10px] uppercase tracking-[0.14em] text-muted">
        {label}
      </span>
      <span className="mt-1 block font-display text-xl text-ink group-hover:text-accent">
        {title}
      </span>
      <span className="mt-1 block text-xs leading-5 text-muted">
        {description}
      </span>
    </Link>
  );
}
