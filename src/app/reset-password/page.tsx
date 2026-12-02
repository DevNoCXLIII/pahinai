import Link from "next/link";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { AuthShell } from "@/components/auth-shell";
import { FormMessage } from "@/components/ui/form-message";

export const metadata = {
  title: "Choose a new password",
};

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; error?: string }>;
}) {
  const { token, error } = await searchParams;

  if (error || !token) {
    return (
      <AuthShell
        title="Reset link expired"
        intro="This link is no longer valid. Request a fresh one from the sign-in page."
      >
        <FormMessage>
          The reset link is missing, invalid, or has expired.
        </FormMessage>
        <Link
          href="/forgot-password"
          className="mt-5 inline-block text-sm text-accent underline decoration-line underline-offset-4"
        >
          Request a new reset link
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Choose a new password"
      intro="Use at least ten characters. You will sign in with the new password next."
    >
      <ResetPasswordForm token={token} />
    </AuthShell>
  );
}
