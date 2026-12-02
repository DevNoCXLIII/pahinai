import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { AuthShell } from "@/components/auth-shell";
import { FormMessage } from "@/components/ui/form-message";
import { roleHome } from "@/lib/roles";
import { getSession } from "@/lib/session";

export const metadata = {
  title: "Sign in",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ reset?: string }>;
}) {
  const session = await getSession();

  if (session) {
    redirect(
      session.user.mustChangePassword
        ? "/set-password"
        : roleHome(session.user.role),
    );
  }

  const { reset } = await searchParams;

  return (
    <AuthShell
      title="Sign in"
      intro="Use your student number or staff email to reach the library."
    >
      {reset ? (
        <FormMessage tone="success" className="mb-5">
          Your password has been reset. Sign in with the new one.
        </FormMessage>
      ) : null}

      <LoginForm />

      <p className="mt-8 border-t border-line pt-5 text-xs leading-6 text-muted">
        Accounts are created by the library administrator. If your setup link
        expired, ask for a new one.
      </p>
    </AuthShell>
  );
}
