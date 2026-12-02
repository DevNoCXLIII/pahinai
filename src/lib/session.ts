import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { isRole, type Role, roleHome } from "@/lib/roles";

export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}

export async function requireAccount(options?: {
  allowPasswordChange?: boolean;
}) {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  if (session.user.mustChangePassword && !options?.allowPasswordChange) {
    redirect("/set-password");
  }

  if (!isRole(session.user.role)) {
    redirect("/login");
  }

  return session;
}

export async function requireRole(role: Role) {
  const session = await requireAccount();

  if (session.user.role !== role) {
    redirect(roleHome(session.user.role));
  }

  return session;
}
