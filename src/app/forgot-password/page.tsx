import { redirect } from "next/navigation";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { AuthShell } from "@/components/auth-shell";
import { roleHome } from "@/lib/roles";
import { getSession } from "@/lib/session";

export const metadata = {
  title: "Reset password",
};

export default async function ForgotPasswordPage() {
  const session = await getSession();

  if (session) {
    redirect(roleHome(session.user.role));
  }

  return (
    <AuthShell
      title="Reset your password"
      intro="Enter the email address on your account and we will send a reset link."
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
