import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { PrintButton } from "@/components/ui/print-button";
import { formatDateTime } from "@/lib/format";
import { STAFF_NAV } from "@/lib/nav";
import { requireRole } from "@/lib/session";
import { getLoanDetails } from "@/server/circulation";

export const metadata = {
  title: "Due slip",
};

export default async function DueSlipPage({
  params,
}: {
  params: Promise<{ loanId: string }>;
}) {
  const session = await requireRole("librarian");
  const { loanId } = await params;
  const loan = await getLoanDetails(loanId);

  if (!loan) {
    notFound();
  }

  return (
    <AppShell user={session.user} nav={STAFF_NAV}>
      <div className="print:hidden">
        <Link
          href={`/staff/loans/${loan.id}`}
          className="mb-5 inline-block text-xs text-muted underline decoration-line underline-offset-4 hover:text-ink"
        >
          Back to loan
        </Link>
        <PageHeader
          eyebrow="Circulation"
          title="Due slip"
          description="Print this slip for the student. The due date is the end of the local day."
          actions={<PrintButton label="Print slip" />}
        />
      </div>

      <div className="mx-auto mt-8 max-w-[80mm] border border-line bg-paper p-6 print:mt-0 print:border-0 print:p-0 print-slip">
        <header className="border-b border-line pb-3">
          <p className="font-display text-2xl leading-none text-ink">
            Pahinai<span className="text-accent">.</span>
          </p>
          <p className="mt-1 text-[10px] uppercase tracking-[0.16em] text-muted">
            University Library · Due date slip
          </p>
        </header>

        <dl className="mt-4 space-y-2 text-sm">
          <Row label="Student" value={loan.studentName} />
          <Row
            label="Student no."
            value={loan.studentNumber ?? loan.username ?? "—"}
          />
          <Row label="Book" value={loan.bookTitle} />
          <Row label="Copy" value={loan.copyCode} mono />
          <Row label="Checked out" value={formatDateTime(loan.checkedOutAt)} />
          <Row
            label="Due"
            value={
              <span className="font-medium">{formatDateTime(loan.dueAt)}</span>
            }
          />
          {loan.returnedAt ? (
            <Row label="Returned" value={formatDateTime(loan.returnedAt)} />
          ) : null}
          {loan.renewalCount > 0 ? (
            <Row label="Renewals" value={String(loan.renewalCount)} />
          ) : null}
        </dl>

        <p className="mt-6 border-t border-line pt-3 text-xs leading-5 text-muted">
          Return the copy to the circulation desk by the due date. Overdue loans
          block new borrowing.
        </p>
      </div>
    </AppShell>
  );
}

function Row({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: ReactNode;
  mono?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-[10px] uppercase tracking-[0.12em] text-muted">
        {label}
      </dt>
      <dd
        className={
          mono ? "text-right font-mono text-xs text-ink" : "text-right text-ink"
        }
      >
        {value}
      </dd>
    </div>
  );
}
