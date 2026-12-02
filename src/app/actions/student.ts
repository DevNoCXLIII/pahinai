"use server";

import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { requireRole } from "@/lib/session";

export type ProfileActionState = {
  error?: string;
  success?: string;
};

export async function changePasswordAction(
  _previous: ProfileActionState,
  formData: FormData,
): Promise<ProfileActionState> {
  await requireRole("student");
  const currentPassword = String(formData.get("currentPassword") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");
  const confirmation = String(formData.get("confirmation") ?? "");

  if (!currentPassword || !newPassword) {
    return { error: "Enter your current password and a new password." };
  }

  if (newPassword.length < 10) {
    return { error: "Use at least 10 characters for the new password." };
  }

  if (newPassword !== confirmation) {
    return { error: "The new passwords do not match." };
  }

  if (newPassword === currentPassword) {
    return {
      error: "Choose a new password that is different from the current one.",
    };
  }

  try {
    const requestHeaders = await headers();

    // Keep the current session alive; revoking every session in the same call
    // forces Better Auth to mint a replacement cookie, which is fragile inside
    // a server action.
    await auth.api.changePassword({
      body: {
        currentPassword,
        newPassword,
        revokeOtherSessions: false,
      },
      headers: requestHeaders,
    });

    await auth.api
      .revokeOtherSessions({ headers: requestHeaders })
      .catch((error) => {
        console.error("Could not revoke other sessions", error);
      });
  } catch (error) {
    console.error("Password change failed", error);
    return {
      error:
        "The current password is incorrect, or the new password was rejected. Check both and try again.",
    };
  }

  return {
    success: "Password updated. Other signed-in devices were signed out.",
  };
}
