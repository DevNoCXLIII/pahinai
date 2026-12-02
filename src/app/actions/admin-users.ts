"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/session";
import {
  type CreateManagedUserInput,
  createManagedUser,
  deactivateManagedUser,
  isManagedRole,
  reactivateManagedUser,
  sendPasswordReset,
  sendSetupLink,
  updateManagedUser,
} from "@/server/admin-users";
import { AppError } from "@/server/errors";

export type AdminActionState = {
  error?: string;
  success?: string;
};

export async function createUserAction(
  _previous: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  await requireRole("admin");
  let createdId: string;

  try {
    const input = parseManagedInput(formData);
    const created = await createManagedUser(input, await headers());
    createdId = created.id;
  } catch (error) {
    return { error: errorMessage(error) };
  }

  revalidatePath("/admin");
  redirect(`/admin/users/${createdId}`);
}

export async function updateUserAction(
  _previous: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  await requireRole("admin");
  const userId = requiredValue(formData, "userId");

  try {
    const input = parseManagedInput(formData);
    await updateManagedUser({ ...input, userId }, await headers());
  } catch (error) {
    return { error: errorMessage(error) };
  }

  revalidatePath("/admin");
  revalidatePath(`/admin/users/${userId}`);
  return { success: "Account details saved." };
}

export async function resendSetupLinkAction(formData: FormData) {
  await requireRole("admin");
  const userId = requiredValue(formData, "userId");
  let error: string | null = null;

  try {
    await sendSetupLink(userId, await headers());
  } catch (cause) {
    error = errorMessage(cause);
  }

  revalidatePath(`/admin/users/${userId}`);
  redirect(
    `/admin/users/${userId}?${error ? `actionError=${encodeURIComponent(error)}` : "notice=setup-sent"}`,
  );
}

export async function sendPasswordResetAction(formData: FormData) {
  await requireRole("admin");
  const userId = requiredValue(formData, "userId");
  let error: string | null = null;

  try {
    await sendPasswordReset(userId);
  } catch (cause) {
    error = errorMessage(cause);
  }

  revalidatePath(`/admin/users/${userId}`);
  redirect(
    `/admin/users/${userId}?${error ? `actionError=${encodeURIComponent(error)}` : "notice=reset-sent"}`,
  );
}

export async function deactivateUserAction(formData: FormData) {
  await requireRole("admin");
  const userId = requiredValue(formData, "userId");
  let error: string | null = null;

  try {
    await deactivateManagedUser(userId, await headers());
  } catch (cause) {
    error = errorMessage(cause);
  }

  revalidatePath("/admin");
  revalidatePath(`/admin/users/${userId}`);
  redirect(
    `/admin/users/${userId}?${error ? `actionError=${encodeURIComponent(error)}` : "notice=deactivated"}`,
  );
}

export async function reactivateUserAction(formData: FormData) {
  await requireRole("admin");
  const userId = requiredValue(formData, "userId");
  let error: string | null = null;

  try {
    await reactivateManagedUser(userId, await headers());
  } catch (cause) {
    error = errorMessage(cause);
  }

  revalidatePath("/admin");
  revalidatePath(`/admin/users/${userId}`);
  redirect(
    `/admin/users/${userId}?${error ? `actionError=${encodeURIComponent(error)}` : "notice=reactivated"}`,
  );
}

function parseManagedInput(formData: FormData): CreateManagedUserInput {
  const role = formData.get("role");

  if (!isManagedRole(role)) {
    throw new AppError("invalid_role", "Choose a valid account role.");
  }

  return {
    role,
    name: value(formData, "name"),
    email: value(formData, "email"),
    studentNumber: value(formData, "studentNumber"),
    program: value(formData, "program"),
    yearLevel: Number(value(formData, "yearLevel") || 0),
    section: value(formData, "section"),
  };
}

function value(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function requiredValue(formData: FormData, key: string) {
  const result = value(formData, key);

  if (!result) {
    throw new AppError("missing_field", `Missing ${key}.`);
  }

  return result;
}

function errorMessage(error: unknown) {
  if (error instanceof AppError) {
    return error.message;
  }

  if (error && typeof error === "object") {
    if ("body" in error) {
      const body = (error as { body?: { message?: string } }).body;
      if (body?.message) {
        return body.message;
      }
    }

    if ("code" in error && (error as { code?: string }).code === "23505") {
      return "That email, student number, or copy code is already in use.";
    }

    if ("message" in error && typeof error.message === "string") {
      return error.message;
    }
  }

  return "Something went wrong. Try again.";
}
