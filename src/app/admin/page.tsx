import Link from "next/link";
import { AccountStatus } from "@/components/admin/account-status";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { formatDateTime } from "@/lib/format";
import { roleLabel } from "@/lib/roles";
import { requireRole } from "@/lib/session";
import {
  getAdminStats,
  isManagedRole,
  listManagedUsers,
} from "@/server/admin-users";

export const metadata = {
  title: "Accounts",
};

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; role?: string }>;
}) {
  const session = await requireRole("admin");
  const { q, role } = await searchParams;
  const roleFilter = isManagedRole(role) ? role : undefined;

  const [stats, users] = await Promise.all([
    getAdminStats(),
    listManagedUsers({ query: q, role: roleFilter }),
  ]);

  return (
    <AppShell user={session.user} nav={[{ href: "/admin", label: "Accounts" }]}>
      <PageHeader
        eyebrow="Administration"
        title="Accounts"
        description="Create and manage student, librarian, and administrator accounts."
        actions={
          <Button asChild>
            <Link href="/admin/users/new">Create account</Link>
          </Button>
        }
      />

      <dl className="mt-8 grid grid-cols-2 gap-6 border-y border-line py-5 sm:grid-cols-5">
        <Stat label="Accounts" value={stats?.total ?? 0} />
        <Stat label="Students" value={stats?.students ?? 0} />
        <Stat label="Librarians" value={stats?.librarians ?? 0} />
        <Stat label="Admins" value={stats?.admins ?? 0} />
        <Stat label="Setup pending" value={stats?.setupPending ?? 0} />
      </dl>

      <form method="get" className="mt-8 flex flex-wrap items-end gap-3">
        <div className="w-full max-w-sm">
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
        <div className="w-full max-w-44">
          <label
            htmlFor="role"
            className="mb-1.5 block text-xs font-medium text-muted"
          >
            Role
          </label>
          <Select id="role" name="role" defaultValue={roleFilter ?? ""}>
            <option value="">All roles</option>
            <option value="student">Students</option>
            <option value="librarian">Librarians</option>
            <option value="admin">Administrators</option>
          </Select>
        </div>
        <Button type="submit" variant="secondary">
          Filter
        </Button>
        {q || roleFilter ? (
          <Link
            href="/admin"
            className="pb-2 text-xs text-muted underline decoration-line underline-offset-4 hover:text-ink"
          >
            Clear
          </Link>
        ) : null}
      </form>

      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-line text-left text-[11px] uppercase tracking-[0.12em] text-muted">
              <th className="pb-2 pr-4 font-medium">Name</th>
              <th className="pb-2 pr-4 font-medium">Identifier</th>
              <th className="pb-2 pr-4 font-medium">Role</th>
              <th className="pb-2 pr-4 font-medium">Status</th>
              <th className="pb-2 font-medium">Last login</th>
            </tr>
          </thead>
          <tbody>
            {users.map((account) => (
              <tr
                key={account.id}
                className="border-b border-line align-top transition-colors hover:bg-surface/60"
              >
                <td className="py-3 pr-4">
                  <Link
                    href={`/admin/users/${account.id}`}
                    className="font-medium text-ink underline decoration-transparent underline-offset-4 hover:decoration-accent"
                  >
                    {account.name}
                  </Link>
                  <div className="mt-0.5 text-xs text-muted">
                    {account.email}
                  </div>
                </td>
                <td className="py-3 pr-4 font-mono text-xs text-muted">
                  {account.role === "student"
                    ? (account.displayUsername ?? account.username ?? "—")
                    : "—"}
                </td>
                <td className="py-3 pr-4 text-xs text-muted">
                  {roleLabel(account.role)}
                </td>
                <td className="py-3 pr-4">
                  <AccountStatus
                    banned={Boolean(account.banned)}
                    setupPending={account.mustChangePassword}
                  />
                </td>
                <td className="py-3 text-xs text-muted">
                  {formatDateTime(account.lastLoginAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {users.length === 0 ? (
        <div className="mt-10 border-t border-line pt-6">
          <p className="font-display text-2xl text-ink">No accounts found</p>
          <p className="mt-2 text-sm text-muted">
            Adjust the search or create a new account.
          </p>
        </div>
      ) : null}
    </AppShell>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <dt className="text-[10px] uppercase tracking-[0.14em] text-muted">
        {label}
      </dt>
      <dd className="mt-1 font-display text-3xl leading-none tabular text-ink">
        {value}
      </dd>
    </div>
  );
}
