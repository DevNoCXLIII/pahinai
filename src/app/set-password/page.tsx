import { redirect } from "next/navigation";
import { SetPasswordForm } from "@/components/auth/set-password-form";
import { AuthShell } from "@/components/auth-shell";
import { roleHome } from "@/lib/roles";
import { requireAccount } from "@/lib/session";

export const metadata = {
  title: "Set your password",
};

export default async function SetPasswordPage() {
  const session = await requireAccount({ allowPasswordChange: true });

  if (!session.user.mustChangePassword) {
    redirect(roleHome(session.user.role));
  }

  return (
    <AuthShell
      title="Set your password"
      intro="This is the last step in setting up your account."
    >
      <SetPasswordForm name={session.user.name} />
    </AuthShell>
  );
}
