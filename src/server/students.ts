import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { books, copies, loans, studentProfiles, user } from "@/db/schema";
import { isOverdue } from "@/domain/borrowing";

export type QueryClient = Pick<typeof db, "select">;

export type StudentAccount = {
  id: string;
  name: string;
  email: string;
  username: string | null;
  displayUsername: string | null;
  banned: boolean | null;
  role: string | null;
  program: string | null;
  yearLevel: number | null;
  section: string | null;
  accountState: "active" | "deactivated";
  hasProfile: boolean;
};

export type BorrowingState = {
  activeLoanCount: number;
  overdueLoanCount: number;
  unresolvedLoanCount: number;
};

export async function getStudentAccount(
  client: QueryClient,
  studentId: string,
): Promise<StudentAccount | null> {
  const [row] = await client
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      username: user.username,
      displayUsername: user.displayUsername,
      banned: user.banned,
      role: user.role,
      program: studentProfiles.program,
      yearLevel: studentProfiles.yearLevel,
      section: studentProfiles.section,
    })
    .from(user)
    .leftJoin(studentProfiles, eq(studentProfiles.userId, user.id))
    .where(eq(user.id, studentId))
    .limit(1);

  if (!row || row.role !== "student") {
    return null;
  }

  return {
    ...row,
    accountState: row.banned ? "deactivated" : "active",
    hasProfile: Boolean(row.program),
  };
}

export async function getStudentByNumber(
  studentNumber: string,
): Promise<StudentAccount | null> {
  const [row] = await db
    .select({ id: user.id })
    .from(user)
    .where(
      and(
        eq(user.username, studentNumber.trim().toLowerCase()),
        eq(user.role, "student"),
      ),
    )
    .limit(1);

  return row ? getStudentAccount(db, row.id) : null;
}

export async function loadBorrowingState(
  client: QueryClient,
  studentId: string,
  now: Date,
): Promise<BorrowingState> {
  const rows = await client
    .select({
      id: loans.id,
      status: loans.status,
      dueAt: loans.dueAt,
      resolvedAt: loans.resolvedAt,
    })
    .from(loans)
    .where(
      and(
        eq(loans.studentId, studentId),
        inArray(loans.status, ["active", "lost", "damaged"]),
      ),
    );

  const activeLoans = rows.filter((loan) => loan.status === "active");
  const unresolved = rows.filter(
    (loan) =>
      (loan.status === "lost" || loan.status === "damaged") && !loan.resolvedAt,
  );

  return {
    activeLoanCount: activeLoans.length,
    overdueLoanCount: activeLoans.filter((loan) => isOverdue(loan.dueAt, now))
      .length,
    unresolvedLoanCount: unresolved.length,
  };
}

export async function getStudentLoanHistory(studentId: string) {
  return db
    .select({
      id: loans.id,
      status: loans.status,
      checkedOutAt: loans.checkedOutAt,
      dueAt: loans.dueAt,
      returnedAt: loans.returnedAt,
      renewalCount: loans.renewalCount,
      copyCode: copies.code,
      bookId: books.id,
      bookTitle: books.title,
      bookAuthors: books.authors,
      coverUrl: books.coverUrl,
    })
    .from(loans)
    .innerJoin(copies, eq(copies.id, loans.copyId))
    .innerJoin(books, eq(books.id, copies.bookId))
    .where(eq(loans.studentId, studentId))
    .orderBy(desc(loans.checkedOutAt));
}
