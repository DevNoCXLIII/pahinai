import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import {
  markLoanDamagedAction,
  markLoanLostAction,
  renewLoanAction,
  returnLoanByIdAction,
} from "@/app/actions/staff";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { LoanStatus } from "@/components/staff/loan-status";
import { ResolutionForm } from "@/components/staff/resolution-form";
import { Button } from "@/components/ui/button";
import { ConfirmSubmit } from "@/components/ui/confirm-submit";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { isOverdue } from "@/domain/borrowing";
import { formatDateTime } from "@/lib/format";
import { STAFF_NAV } from "@/lib/nav";
import { requireRole } from "@/lib/session";
import { getLoanDetails } from "@/server/circulation";

export const metadata = {
  title: "Loan",
};

const notices: Record<string, string> = {
  returned: "Copy returned. It is available on the shelf again.",
  renewed: "Loan renewed from the current due date.",
  lost: "Copy marked lost. The student is blocked until the case is resolved.",
  damaged:
    "Copy marked damaged. The student is blocked until the case is resolved.",
  resolved: "Lost or damaged case resolved.",
};

export default async function LoanDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ loanId: string }>;
  searchParams: Promise<{ notice?: string; actionError?: string }>;
}) {
  const session = await requireRole("librarian");
  const { loanId } = await params;
  const { notice, actionError } = await searchParams;
  const loan = await getLoanDetails(loanId);

  if (!loan) {
    notFound();
  }

  const overdue = loan.status === "active" && isOverdue(loan.dueAt, new Date());
  const unresolved =
    (loan.status === "lost" || loan.status === "damaged") && !loan.resolvedAt;
  const noticeText = notice ? notices[notice] : undefined;

  return (
    <AppShell user={session.user} nav={STAFF_NAV}>
      <Link
        href="/staff/loans"
        className="mb-5 inline-block text-xs text-muted underline decoration-line underline-offset-4 hover:text-ink"
      >
        Back to loans
      </Link>

      <PageHeader
        eyebrow="Loan record"
        title={loan.bookTitle}
        description={`${loan.studentName} · ${loan.studentNumber ?? loan.username}`}
        actions={
          <Button asChild variant="secondary" size="sm">
            <Link href={`/staff/loans/${loan.id}/slip`}>Print due slip</Link>
          </Button>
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

      <div className="mt-8 grid gap-10 lg:grid-cols-[1.2fr_0.8fr]">
        <div>
          <dl className="grid gap-x-8 gap-y-5 border-y border-line py-5 text-sm sm:grid-cols-2">
            <Meta
              label="Status"
              value={<LoanStatus status={loan.status} overdue={overdue} />}
            />
            <Meta label="Renewals" value={String(loan.renewalCount)} />
            <Meta label="Copy" value={loan.copyCode} mono />
            <Meta label="Book" value={loan.bookTitle} />
            <Meta
              label="Checked out"
              value={formatDateTime(loan.checkedOutAt)}
            />
            <Meta
              label="Due"
              value={
                <span className={overdue ? "text-warning" : undefined}>
                  {formatDateTime(loan.dueAt)}
                </span>
              }
            />
            {loan.returnedAt ? (
              <Meta label="Returned" value={formatDateTime(loan.returnedAt)} />
            ) : null}
            {loan.lastRenewedAt ? (
              <Meta
                label="Last renewed"
                value={formatDateTime(loan.lastRenewedAt)}
              />
            ) : null}
            {loan.overrideReason ? (
              <Meta label="Limit override" value={loan.overrideReason} />
            ) : null}
          </dl>

          {unresolved ? (
            <section className="mt-8 border-t border-line pt-6">
              <h2 className="font-display text-2xl text-ink">Resolve case</h2>
              <p className="mt-1 max-w-xl text-sm leading-6 text-muted">
                The copy is marked {loan.status}. Add a note and close the case
                when the library has decided what happened.
              </p>
              <div className="mt-5 max-w-lg">
                <ResolutionForm loanId={loan.id} />
              </div>
            </section>
          ) : null}

          {loan.resolutionNote ? (
            <section className="mt-8 border-t border-line pt-6">
              <h2 className="font-display text-2xl text-ink">
                Resolution record
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-ink">
                {loan.resolutionNote}
              </p>
              <p className="mt-1 text-xs text-muted">
                Resolved {formatDateTime(loan.resolvedAt)}
              </p>
            </section>
          ) : null}
        </div>

        <aside className="space-y-6">
          <section className="border border-line p-5">
            <h2 className="font-display text-xl text-ink">Actions</h2>

            {loan.status === "active" ? (
              <div className="mt-4 space-y-4">
                <form action={returnLoanByIdAction}>
                  <input type="hidden" name="loanId" value={loan.id} />
                  <SubmitButton variant="secondary" size="sm">
                    Mark returned
                  </SubmitButton>
                </form>

                <form action={renewLoanAction}>
                  <input type="hidden" name="loanId" value={loan.id} />
                  <SubmitButton
                    variant="secondary"
                    size="sm"
                    disabled={loan.renewalCount >= 1}
                  >
                    {loan.renewalCount >= 1 ? "Renewal used" : "Renew once"}
                  </SubmitButton>
                </form>

                <div className="border-t border-line pt-4">
                  <p className="mb-2 text-xs leading-5 text-muted">
                    Mark the copy lost or damaged only when it is not coming
                    back intact. The student is blocked until the case is
                    resolved.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <form action={markLoanLostAction}>
                      <input type="hidden" name="loanId" value={loan.id} />
                      <ConfirmSubmit
                        label="Mark lost"
                        confirmLabel="Confirm lost"
                        warning="This blocks the student from new loans until the case is resolved."
                      />
                    </form>
                    <form action={markLoanDamagedAction}>
                      <input type="hidden" name="loanId" value={loan.id} />
                      <ConfirmSubmit
                        label="Mark damaged"
                        confirmLabel="Confirm damaged"
                        warning="This blocks the student from new loans until the case is resolved."
                      />
                    </form>
                  </div>
                </div>
              </div>
            ) : (
              <p className="mt-4 text-sm leading-6 text-muted">
                {unresolved
                  ? "Resolve the case in the main column. No other loan actions are available."
                  : "This loan is closed. Its record stays for history."}
              </p>
            )}
          </section>

          <section className="border border-line p-5">
            <h2 className="font-display text-xl text-ink">Linked records</h2>
            <div className="mt-4 space-y-2 text-sm">
              <Link
                href={`/staff/students/${loan.studentId}`}
                className="block text-accent underline decoration-line underline-offset-4"
              >
                Student record
              </Link>
              <Link
                href={`/staff/catalog/${loan.bookId}`}
                className="block text-accent underline decoration-line underline-offset-4"
              >
                Book record
              </Link>
              <Link
                href={`/staff/loans/${loan.id}/slip`}
                className="block text-accent underline decoration-line underline-offset-4"
              >
                Due slip
              </Link>
            </div>
          </section>
        </aside>
      </div>
    </AppShell>
  );
}

function Meta({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: ReactNode;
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
