import Link from "next/link";
import { CreateUserForm } from "@/components/admin/create-user-form";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { requireRole } from "@/lib/session";

export const metadata = {
  title: "Create account",
};

export default async function CreateUserPage() {
  const session = await requireRole("admin");

  return (
    <AppShell user={session.user} nav={[{ href: "/admin", label: "Accounts" }]}>
      <Link
        href="/admin"
        className="mb-5 inline-block text-xs text-muted underline decoration-line underline-offset-4 hover:text-ink"
      >
        Back to accounts
      </Link>

      <PageHeader
        eyebrow="Administration"
        title="Create account"
        description="Create one account at a time. The setup link is emailed immediately and can be copied from the account page if delivery fails."
      />

      <div className="mt-8 max-w-2xl">
        <CreateUserForm />
      </div>
    </AppShell>
  );
}
