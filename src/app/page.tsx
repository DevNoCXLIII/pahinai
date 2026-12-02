import { redirect } from "next/navigation";
import { roleHome } from "@/lib/roles";
import { getSession } from "@/lib/session";

export default async function HomePage() {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  if (session.user.mustChangePassword) {
    redirect("/set-password");
  }

  redirect(roleHome(session.user.role));
}
