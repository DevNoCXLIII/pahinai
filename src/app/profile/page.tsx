import { notFound } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { ChangePasswordForm } from "@/components/student/change-password-form";
import { StatusLabel } from "@/components/ui/status-label";
import { db } from "@/db";
import { STUDENT_NAV } from "@/lib/nav";
import { requireRole } from "@/lib/session";
import { getStudentAccount } from "@/server/students";

export const metadata = {
  title: "Profile",
};

export default async function ProfilePage() {
  const session = await requireRole("student");
  const account = await getStudentAccount(db, session.user.id);

  if (!account) {
    notFound();
  }

  return (
    <AppShell user={session.user} nav={STUDENT_NAV}>
      <PageHeader
        eyebrow="Student portal"
        title="Profile"
        description="Your library record is maintained by the administration. Contact them to change your name, email, program, or student number."
      />

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_0.8fr]">
        <section>
          <h2 className="font-display text-2xl text-ink">Library record</h2>
          <dl className="mt-5 grid gap-x-8 gap-y-5 border-y border-line py-5 text-sm sm:grid-cols-2">
            <Meta label="Full name" value={account.name} />
            <Meta
              label="Student number"
              value={account.displayUsername ?? account.username ?? "—"}
            />
            <Meta label="Email" value={account.email} />
            <Meta
              label="Program"
              value={
                account.program
                  ? `${account.program} · Year ${account.yearLevel ?? "—"}${account.section ? ` · ${account.section}` : ""}`
                  : "—"
              }
            />
            <div>
              <dt className="text-[10px] uppercase tracking-[0.14em] text-muted">
                Account
              </dt>
              <dd className="mt-2">
                <StatusLabel
                  tone={
                    account.accountState === "deactivated"
                      ? "danger"
                      : "success"
                  }
                >
                  {account.accountState === "deactivated"
                    ? "Deactivated"
                    : "Active"}
                </StatusLabel>
              </dd>
            </div>
          </dl>
          <p className="mt-4 text-xs leading-5 text-muted">
            Your student number is also your sign-in name. Your email receives
            setup and password-reset links.
          </p>
        </section>

        <section>
          <h2 className="font-display text-2xl text-ink">Password</h2>
          <p className="mt-1 text-sm leading-6 text-muted">
            Changing your password signs you out on other devices.
          </p>
          <div className="mt-6">
            <ChangePasswordForm />
          </div>
        </section>
      </div>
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
