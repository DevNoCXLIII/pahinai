"use server";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { user } from "@/db/schema";
import { auth } from "@/lib/auth";
import { env } from "@/lib/env";
import { roleHome } from "@/lib/roles";
import { requireAccount } from "@/lib/session";

export type AuthFormState = {
  error?: string;
  notice?: string;
};

const MIN_PASSWORD_LENGTH = 10;

function validateNewPassword(password: string, confirmation?: string) {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
  }

  if (password.length > 128) {
    return "Use no more than 128 characters.";
  }

  if (confirmation !== undefined && password !== confirmation) {
    return "The passwords do not match.";
  }

  return null;
}

function loginError(error: unknown) {
  if (error && typeof error === "object" && "body" in error) {
    const body = (error as { body?: { code?: string } }).body;
    if (body?.code === "BANNED_USER") {
      return "This account is deactivated. Contact the library administrator.";
    }
  }

  return "We could not sign you in with those details.";
}

export async function loginAction(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const identifier = String(formData.get("identifier") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!identifier || !password) {
    return { error: "Enter your student number or email, and your password." };
  }

  const requestHeaders = await headers();
  let account: { role?: string | null; mustChangePassword?: boolean };

  try {
    const result = identifier.includes("@")
      ? await auth.api.signInEmail({
          body: { email: identifier, password },
          headers: requestHeaders,
        })
      : await auth.api.signInUsername({
          body: { username: identifier, password },
          headers: requestHeaders,
        });

    account = result.user as unknown as typeof account;
  } catch (error) {
    return { error: loginError(error) };
  }

  if (account.mustChangePassword) {
    redirect("/set-password");
  }

  redirect(roleHome(account.role));
}

export async function logoutAction() {
  try {
    await auth.api.signOut({ headers: await headers() });
  } catch {
    // The cookie may already be gone; redirecting is still the right outcome.
  }

  redirect("/login");
}

export async function requestPasswordResetAction(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const email = String(formData.get("email") ?? "").trim();

  if (!email.includes("@")) {
    return { error: "Enter the email address on your account." };
  }

  try {
    await auth.api.requestPasswordReset({
      body: {
        email,
        redirectTo: `${env.APP_URL}/reset-password`,
      },
    });
  } catch {
    // Return the same message whether or not the account exists.
  }

  return {
    notice:
      "If that email belongs to an account, a reset link is on its way. Check the inbox and spam folder.",
  };
}

export async function resetPasswordAction(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirmation = String(formData.get("confirmation") ?? "");

  if (!token) {
    return {
      error: "This reset link is missing its token. Request a new link.",
    };
  }

  const passwordError = validateNewPassword(password, confirmation);
  if (passwordError) {
    return { error: passwordError };
  }

  try {
    await auth.api.resetPassword({
      body: { newPassword: password, token },
    });
  } catch {
    return {
      error:
        "This reset link is invalid or has expired. Request a new one from the sign-in page.",
    };
  }

  redirect("/login?reset=1");
}

export async function setPasswordAction(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const session = await requireAccount({ allowPasswordChange: true });
  const password = String(formData.get("password") ?? "");
  const confirmation = String(formData.get("confirmation") ?? "");

  const passwordError = validateNewPassword(password, confirmation);
  if (passwordError) {
    return { error: passwordError };
  }

  try {
    await auth.api.setPassword({
      body: { newPassword: password },
      headers: await headers(),
    });
  } catch {
    return {
      error:
        "We could not set your password. Sign in again, or use the password reset link on the sign-in page.",
    };
  }

  await db
    .update(user)
    .set({ mustChangePassword: false })
    .where(eq(user.id, session.user.id));

  redirect(roleHome(session.user.role));
}
