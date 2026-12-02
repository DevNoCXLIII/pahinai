import { randomUUID } from "node:crypto";
import { and, count, desc, eq, ilike, isNull, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { emailLog, studentProfiles, user } from "@/db/schema";
import { auth } from "@/lib/auth";
import { env } from "@/lib/env";
import { ROLES, type Role } from "@/lib/roles";
import { AppError } from "@/server/errors";
import { loadBorrowingState } from "@/server/students";

export type ManagedUserRole = Role;

export type CreateManagedUserInput = {
  role: ManagedUserRole;
  name: string;
  email: string;
  studentNumber?: string;
  program?: string;
  yearLevel?: number;
  section?: string;
};

export type UpdateManagedUserInput = CreateManagedUserInput & {
  userId: string;
};

export type ManagedUserListFilters = {
  query?: string;
  role?: ManagedUserRole;
};

export async function listManagedUsers(filters: ManagedUserListFilters = {}) {
  const conditions = [];

  if (filters.query?.trim()) {
    const term = `%${filters.query.trim()}%`;
    conditions.push(
      or(
        ilike(user.name, term),
        ilike(user.email, term),
        ilike(user.username, term),
        ilike(user.displayUsername, term),
      ),
    );
  }

  if (filters.role) {
    conditions.push(eq(user.role, filters.role));
  }

  return db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      username: user.username,
      displayUsername: user.displayUsername,
      role: user.role,
      banned: user.banned,
      mustChangePassword: user.mustChangePassword,
      createdAt: user.createdAt,
      lastLoginAt: sql<Date | null>`(
        select max(created_at) from "session" where user_id = "user"."id"
      )`,
      activeLoanCount: sql<number>`(
        select count(*)::int from "loans"
        where student_id = "user"."id" and status = 'active'
      )`,
    })
    .from(user)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(user.createdAt))
    .limit(100);
}

export async function getManagedUser(userId: string) {
  const [row] = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      username: user.username,
      displayUsername: user.displayUsername,
      role: user.role,
      banned: user.banned,
      banReason: user.banReason,
      mustChangePassword: user.mustChangePassword,
      createdAt: user.createdAt,
      program: studentProfiles.program,
      yearLevel: studentProfiles.yearLevel,
      section: studentProfiles.section,
      lastLoginAt: sql<Date | null>`(
        select max(created_at) from "session" where user_id = "user"."id"
      )`,
    })
    .from(user)
    .leftJoin(studentProfiles, eq(studentProfiles.userId, user.id))
    .where(eq(user.id, userId))
    .limit(1);

  if (!row) {
    return null;
  }

  const setupLink = await getLatestEmailLink(row.id, "setup_link");
  const resetLink = await getLatestEmailLink(row.id, "password_reset");
  const borrowingState =
    row.role === "student"
      ? await loadBorrowingState(db, row.id, new Date())
      : null;

  return {
    ...row,
    setupLink,
    resetLink,
    borrowingState,
  };
}

export async function getAdminStats() {
  const [row] = await db
    .select({
      total: sql<number>`count(*)::int`,
      students: sql<number>`count(*) filter (where role = 'student')::int`,
      librarians: sql<number>`count(*) filter (where role = 'librarian')::int`,
      admins: sql<number>`count(*) filter (where role = 'admin')::int`,
      setupPending: sql<number>`count(*) filter (where must_change_password = true)::int`,
      deactivated: sql<number>`count(*) filter (where banned = true)::int`,
    })
    .from(user);

  return row;
}

export async function createManagedUser(
  input: CreateManagedUserInput,
  requestHeaders: Headers,
) {
  const normalized = normalizeManagedInput(input);
  await ensureEmailAvailable(normalized.email);

  if (normalized.role === "student") {
    await ensureUsernameAvailable(normalized.studentNumber);
  }

  const result = await auth.api.createUser({
    body: {
      email: normalized.email,
      password: randomSetupPassword(),
      name: normalized.name,
      role: normalized.role,
      data: {
        mustChangePassword: true,
        ...(normalized.role === "student"
          ? {
              username: normalized.studentNumber.toLowerCase(),
              displayUsername: normalized.studentNumber,
            }
          : {}),
      },
    },
    headers: requestHeaders,
  });

  if (normalized.role === "student") {
    try {
      await db.insert(studentProfiles).values({
        userId: result.user.id,
        program: normalized.program,
        yearLevel: normalized.yearLevel,
        section: normalized.section,
      });
    } catch (error) {
      await auth.api
        .removeUser({
          body: { userId: result.user.id },
          headers: requestHeaders,
        })
        .catch(() => undefined);
      throw error;
    }
  }

  await sendSetupLink(result.user.id, requestHeaders).catch((error) => {
    console.error("Setup link could not be sent", error);
  });

  return result.user;
}

export async function updateManagedUser(
  input: UpdateManagedUserInput,
  requestHeaders: Headers,
) {
  const target = await requireManagedUser(input.userId);
  const normalized = normalizeManagedInput({
    ...input,
    role: (target.role as ManagedUserRole) ?? input.role,
  });

  await ensureEmailAvailable(normalized.email, input.userId);

  if (normalized.role === "student") {
    await ensureUsernameAvailable(normalized.studentNumber, input.userId);
  }

  const result = await auth.api.adminUpdateUser({
    body: {
      userId: input.userId,
      data: {
        name: normalized.name,
        email: normalized.email,
        ...(normalized.role === "student"
          ? {
              username: normalized.studentNumber.toLowerCase(),
              displayUsername: normalized.studentNumber,
            }
          : {}),
      },
    },
    headers: requestHeaders,
  });

  if (normalized.role === "student") {
    await db
      .insert(studentProfiles)
      .values({
        userId: input.userId,
        program: normalized.program,
        yearLevel: normalized.yearLevel,
        section: normalized.section,
      })
      .onConflictDoUpdate({
        target: studentProfiles.userId,
        set: {
          program: normalized.program,
          yearLevel: normalized.yearLevel,
          section: normalized.section,
          updatedAt: new Date(),
        },
      });
  }

  return result;
}

export async function deactivateManagedUser(
  userId: string,
  requestHeaders: Headers,
) {
  const target = await requireManagedUser(userId);

  if (target.role === "admin" && !target.banned) {
    const activeAdmins = await countActiveAdmins();

    if (activeAdmins <= 1) {
      throw new AppError(
        "last_admin",
        "You cannot deactivate the last active administrator.",
      );
    }
  }

  await auth.api.banUser({
    body: {
      userId,
      banReason: "Deactivated by a library administrator",
    },
    headers: requestHeaders,
  });
}

export async function reactivateManagedUser(
  userId: string,
  requestHeaders: Headers,
) {
  await requireManagedUser(userId);
  await auth.api.unbanUser({ body: { userId }, headers: requestHeaders });
}

export async function sendSetupLink(userId: string, requestHeaders: Headers) {
  const target = await requireManagedUser(userId);

  await auth.api.signInMagicLink({
    body: {
      email: target.email,
      callbackURL: "/set-password",
    },
    headers: requestHeaders,
  });
}

export async function sendPasswordReset(userId: string) {
  const target = await requireManagedUser(userId);

  await auth.api.requestPasswordReset({
    body: {
      email: target.email,
      redirectTo: `${env.APP_URL}/reset-password`,
    },
  });
}

export async function getLatestEmailLink(
  userId: string,
  kind: "setup_link" | "password_reset",
) {
  const [row] = await db
    .select({
      url: emailLog.url,
      status: emailLog.status,
      createdAt: emailLog.createdAt,
    })
    .from(emailLog)
    .where(and(eq(emailLog.userId, userId), eq(emailLog.kind, kind)))
    .orderBy(desc(emailLog.createdAt))
    .limit(1);

  return row ?? null;
}

export async function countActiveAdmins() {
  const [row] = await db
    .select({ value: count() })
    .from(user)
    .where(
      and(
        eq(user.role, "admin"),
        or(eq(user.banned, false), isNull(user.banned)),
      ),
    );

  return Number(row?.value ?? 0);
}

export function isManagedRole(value: unknown): value is ManagedUserRole {
  return typeof value === "string" && ROLES.includes(value as Role);
}

async function requireManagedUser(userId: string) {
  const [row] = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      banned: user.banned,
    })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1);

  if (!row) {
    throw new AppError("user_not_found", "This account does not exist.");
  }

  return row;
}

async function ensureEmailAvailable(email: string, excludeUserId?: string) {
  const [existing] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, email))
    .limit(1);

  if (existing && existing.id !== excludeUserId) {
    throw new AppError(
      "email_taken",
      "Another account already uses this email address.",
    );
  }
}

async function ensureUsernameAvailable(
  studentNumber: string,
  excludeUserId?: string,
) {
  const [existing] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.username, studentNumber.toLowerCase()))
    .limit(1);

  if (existing && existing.id !== excludeUserId) {
    throw new AppError(
      "student_number_taken",
      "Another student already uses this student number.",
    );
  }
}

function normalizeManagedInput(input: CreateManagedUserInput) {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const role = input.role;

  if (!isManagedRole(role)) {
    throw new AppError("invalid_role", "Choose a valid account role.");
  }

  if (!name) {
    throw new AppError("name_required", "Enter the account holder's name.");
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new AppError("invalid_email", "Enter a valid email address.");
  }

  if (role !== "student") {
    return {
      role,
      name,
      email,
      studentNumber: "",
      program: "",
      yearLevel: 1,
      section: "",
    };
  }

  const studentNumber = input.studentNumber?.trim() ?? "";

  if (!/^[a-zA-Z0-9._-]{3,32}$/.test(studentNumber)) {
    throw new AppError(
      "invalid_student_number",
      "Use 3–32 letters, numbers, dots, underscores, or hyphens for the student number.",
    );
  }

  const program = input.program?.trim() ?? "";

  if (!program) {
    throw new AppError("program_required", "Enter the student's program.");
  }

  const yearLevel = Number(input.yearLevel);

  if (!Number.isInteger(yearLevel) || yearLevel < 1 || yearLevel > 6) {
    throw new AppError(
      "invalid_year_level",
      "Year level must be between 1 and 6.",
    );
  }

  return {
    role,
    name,
    email,
    studentNumber,
    program,
    yearLevel,
    section: input.section?.trim() ?? "",
  };
}

function randomSetupPassword() {
  return `${randomUUID()}!Aa1`;
}
