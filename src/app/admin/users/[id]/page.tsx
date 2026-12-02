import Link from "next/link";
import { notFound } from "next/navigation";
import {
  deactivateUserAction,
  reactivateUserAction,
  resendSetupLinkAction,
  sendPasswordResetAction,
} from "@/app/actions/admin-users";
import { AccountStatus } from "@/components/admin/account-status";
import { EditUserForm } from "@/components/admin/edit-user-form";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { ConfirmSubmit } from "@/components/ui/confirm-submit";
import { CopyButton } from "@/components/ui/copy-button";
import { FormMessage } from "@/components/ui/form-message";
import { SubmitButton } from "@/components/ui/submit-button";
import { formatDateTime } from "@/lib/format";
import { roleLabel } from "@/lib/roles";
import { requireRole } from "@/lib/session";
import { getManagedUser } from "@/server/admin-users";

export const metadata = {
  title: "Account",
};

const notices: Record<string, string> = {
  "setup-sent": "Setup link sent. The latest link is available below.",
  "reset-sent": "Password reset email sent.",
  deactivated:
    "Account deactivated. Existing loans remain with the librarian to resolve.",
  reactivated: "Account reactivated. The person can sign in again.",
};

export default async function AdminUserPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ notice?: string; actionError?: string }>;
}) {
  const session = await requireRole("admin");
  const { id } = await params;
  const { notice, actionError } = await searchParams;
  const account = await getManagedUser(id);

  if (!account) {
    notFound();
  }

  const isStudent = account.role === "student";
  const activeLoans = account.borrowingState?.activeLoanCount ?? 0;
  const noticeText = notice ? notices[notice] : undefined;

  return (
    <AppShell user={session.user} nav={[{ href: "/admin", label: "Accounts" }]}>
      <Link
        href="/admin"
        className="mb-5 inline-block text-xs text-muted underline decoration-line underline-offset-4 hover:text-ink"
      >
        Back to accounts
      </Link>

      <PageHeader
        eyebrow={roleLabel(account.role)}
        title={account.name}
        description={account.email}
      />

      {noticeText ? (
        <FormMessage tone="success" className="mt-6">
          {noticeText}
        </FormMessage>
      ) : null}

      {actionError ? (
        <FormMessage className="mt-6">{actionError}</FormMessage>
      ) : null}

      {activeLoans > 0 ? (
        <div className="mt-6 border-l-2 border-warning bg-surface px-4 py-3 text-sm leading-6 text-warning">
          This student has {activeLoans} active loan
          {activeLoans === 1 ? "" : "s"}. Deactivating blocks sign-in and new
          loans, but the librarian must still resolve the books.
        </div>
      ) : null}

      <div className="mt-8 grid gap-10 lg:grid-cols-[1.15fr_0.85fr]">
        <section>
          <h2 className="font-display text-2xl text-ink">Profile</h2>
          <p className="mt-1 text-sm text-muted">
            Changes here update the account record. The role does not change.
          </p>
          <div className="mt-6">
            <EditUserForm user={account} />
          </div>
        </section>

        <aside className="space-y-6">
          <section className="border border-line p-5">
            <h2 className="font-display text-xl text-ink">Account</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <Meta label="Role" value={roleLabel(account.role)} />
              <div>
                <dt className="text-xs uppercase tracking-[0.12em] text-muted">
                  Status
                </dt>
                <dd className="mt-1">
                  <AccountStatus
                    banned={Boolean(account.banned)}
                    setupPending={account.mustChangePassword}
                  />
                </dd>
              </div>
              <Meta
                label="Last login"
                value={formatDateTime(account.lastLoginAt)}
              />
              <Meta label="Created" value={formatDateTime(account.createdAt)} />
              {isStudent ? (
                <>
                  <Meta
                    label="Student number"
                    value={account.displayUsername ?? account.username ?? "—"}
                  />
                  <Meta
                    label="Program"
                    value={
                      account.program
                        ? `${account.program} · Year ${account.yearLevel ?? "—"}${account.section ? ` · ${account.section}` : ""}`
                        : "—"
                    }
                  />
                  <Meta label="Active loans" value={String(activeLoans)} />
                </>
              ) : null}
              {account.banned && account.banReason ? (
                <Meta label="Deactivation note" value={account.banReason} />
              ) : null}
            </dl>

            <div className="mt-5 flex flex-wrap items-start gap-3 border-t border-line pt-5">
              <form action={resendSetupLinkAction}>
                <input type="hidden" name="userId" value={account.id} />
                <SubmitButton variant="secondary" size="sm">
                  Resend setup link
                </SubmitButton>
              </form>

              <form action={sendPasswordResetAction}>
                <input type="hidden" name="userId" value={account.id} />
                <SubmitButton variant="secondary" size="sm">
                  Send password reset
                </SubmitButton>
              </form>

              {account.banned ? (
                <form action={reactivateUserAction}>
                  <input type="hidden" name="userId" value={account.id} />
                  <SubmitButton size="sm">Reactivate account</SubmitButton>
                </form>
              ) : (
                <form action={deactivateUserAction}>
                  <input type="hidden" name="userId" value={account.id} />
                  <ConfirmSubmit
                    label="Deactivate account"
                    confirmLabel="Confirm deactivation"
                    warning={
                      activeLoans > 0
                        ? `This student still has ${activeLoans} active loan${activeLoans === 1 ? "" : "s"}. Deactivation blocks sign-in and new loans; the librarian must resolve the books.`
                        : "Deactivation blocks sign-in and new loans immediately."
                    }
                  />
                </form>
              )}
            </div>
          </section>

          <EmailLinkPanel
            title="Setup link"
            description="The latest account setup link. Use it when email delivery failed or the person needs help in person."
            link={account.setupLink}
          />

          <EmailLinkPanel
            title="Password reset link"
            description="The latest reset link. Reset links expire after one hour."
            link={account.resetLink}
          />
        </aside>
      </div>
    </AppShell>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-[0.12em] text-muted">
        {label}
      </dt>
      <dd className="mt-1 text-ink">{value}</dd>
    </div>
  );
}

function EmailLinkPanel({
  title,
  description,
  link,
}: {
  title: string;
  description: string;
  link: {
    url: string | null;
    status: "sent" | "logged" | "failed";
    createdAt: Date;
  } | null;
}) {
  return (
    <section className="border border-line p-5">
      <h2 className="font-display text-xl text-ink">{title}</h2>
      <p className="mt-1 text-sm leading-6 text-muted">{description}</p>

      {link?.url ? (
        <details className="mt-4">
          <summary className="cursor-pointer text-sm text-accent">
            Show latest link
          </summary>
          <div className="mt-3 space-y-2">
            <p className="break-all font-mono text-xs leading-5 text-ink">
              {link.url}
            </p>
            <CopyButton value={link.url} />
          </div>
        </details>
      ) : (
        <p className="mt-4 text-sm text-muted">
          No link has been generated yet.
        </p>
      )}

      <p className="mt-4 text-xs text-muted">
        {link
          ? `${link.status === "sent" ? "Email sent" : link.status === "logged" ? "Logged to console" : "Email failed"} · ${formatDateTime(link.createdAt)}`
          : "Generate one with the account actions above."}
      </p>
    </section>
  );
}
