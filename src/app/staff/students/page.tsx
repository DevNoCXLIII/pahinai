import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusLabel } from "@/components/ui/status-label";
import { TableRowLink } from "@/components/ui/table-row-link";
import { STAFF_NAV } from "@/lib/nav";
import { requireRole } from "@/lib/session";
import { searchStudents } from "@/server/staff";

export const metadata = {
  title: "Students",
};

export default async function StudentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const session = await requireRole("librarian");
  const { q } = await searchParams;
  const students = await searchStudents(q);

  return (
    <AppShell user={session.user} nav={STAFF_NAV}>
      <PageHeader
        eyebrow="Librarian"
        title="Students"
        description="Find a borrower, check their limits, and see whether a block is active."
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
            placeholder="Name, email, or student number"
          />
        </div>
        <Button type="submit" variant="secondary">
          Search
        </Button>
        {q ? (
          <Link
            href="/staff/students"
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
              <th className="pb-2 pr-4 font-medium">Student</th>
              <th className="pb-2 pr-4 font-medium">Number</th>
              <th className="pb-2 pr-4 font-medium">Program</th>
              <th className="pb-2 pr-4 font-medium">Active</th>
              <th className="pb-2 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {students.map((student) => (
              <tr key={student.id} className="border-b border-line align-top">
                <td className="py-3 pr-4">
                  <TableRowLink
                    href={`/staff/students/${student.id}`}
                    className="font-medium text-ink underline decoration-transparent underline-offset-4 hover:decoration-accent"
                  >
                    {student.name}
                  </TableRowLink>
                  <div className="mt-0.5 text-xs text-muted">
                    {student.email}
                  </div>
                </td>
                <td className="py-3 pr-4 font-mono text-xs text-muted">
                  {student.displayUsername ?? student.username ?? "—"}
                </td>
                <td className="py-3 pr-4 text-xs text-muted">
                  {student.program
                    ? `${student.program} · Year ${student.yearLevel ?? "—"}${student.section ? ` · ${student.section}` : ""}`
                    : "—"}
                </td>
                <td className="py-3 pr-4 tabular text-ink">
                  {student.activeLoanCount}
                </td>
                <td className="py-3">
                  <StudentStatus
                    banned={Boolean(student.banned)}
                    overdue={student.overdueCount}
                    unresolved={student.unresolvedCount}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {students.length === 0 ? (
        <div className="mt-10 border-t border-line pt-6">
          <p className="font-display text-2xl text-ink">No students found</p>
          <p className="mt-2 text-sm text-muted">
            Adjust the search or ask an administrator to create the account.
          </p>
        </div>
      ) : null}
    </AppShell>
  );
}

function StudentStatus({
  banned,
  overdue,
  unresolved,
}: {
  banned: boolean;
  overdue: number;
  unresolved: number;
}) {
  if (banned) {
    return <StatusLabel tone="danger">Deactivated</StatusLabel>;
  }

  if (overdue > 0) {
    return <StatusLabel tone="danger">Overdue</StatusLabel>;
  }

  if (unresolved > 0) {
    return <StatusLabel tone="danger">Unresolved</StatusLabel>;
  }

  return <StatusLabel tone="success">Clear</StatusLabel>;
}
