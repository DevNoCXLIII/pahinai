import { and, count, eq, ilike, isNull, lt, ne, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { books, copies, loans, studentProfiles, user } from "@/db/schema";
import { getOverdueLoans } from "@/server/circulation";
import {
  getStudentAccount,
  getStudentLoanHistory,
  loadBorrowingState,
} from "@/server/students";

export type LoanListFilter = "active" | "overdue" | "returned" | "all";

export async function getStaffDashboard(now = new Date()) {
  const [bookRow] = await db
    .select({ value: count() })
    .from(books)
    .where(isNull(books.archivedAt));
  const [copyRow] = await db
    .select({ value: count() })
    .from(copies)
    .where(ne(copies.status, "withdrawn"));
  const [onLoanRow] = await db
    .select({ value: count() })
    .from(copies)
    .where(eq(copies.status, "on_loan"));
  const [overdueRow] = await db
    .select({ value: count() })
    .from(loans)
    .where(and(eq(loans.status, "active"), lt(loans.dueAt, now)));

  return {
    books: Number(bookRow?.value ?? 0),
    copies: Number(copyRow?.value ?? 0),
    onLoan: Number(onLoanRow?.value ?? 0),
    overdue: Number(overdueRow?.value ?? 0),
    overdueLoans: await getOverdueLoans(now),
  };
}

export async function listLoans(
  filter: LoanListFilter = "active",
  now = new Date(),
) {
  const conditions = [];

  if (filter === "active" || filter === "overdue") {
    conditions.push(eq(loans.status, "active"));
  }

  if (filter === "overdue") {
    conditions.push(lt(loans.dueAt, now));
  }

  if (filter === "returned") {
    conditions.push(eq(loans.status, "returned"));
  }

  return db
    .select({
      id: loans.id,
      status: loans.status,
      dueAt: loans.dueAt,
      checkedOutAt: loans.checkedOutAt,
      returnedAt: loans.returnedAt,
      studentId: loans.studentId,
      studentName: user.name,
      studentNumber: user.displayUsername,
      username: user.username,
      copyCode: copies.code,
      bookTitle: books.title,
    })
    .from(loans)
    .innerJoin(user, eq(user.id, loans.studentId))
    .innerJoin(copies, eq(copies.id, loans.copyId))
    .innerJoin(books, eq(books.id, copies.bookId))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(loans.dueAt)
    .limit(100);
}

export async function searchStudents(query?: string) {
  const conditions = [eq(user.role, "student")];

  if (query?.trim()) {
    const term = `%${query.trim()}%`;
    const search = or(
      ilike(user.name, term),
      ilike(user.email, term),
      ilike(user.username, term),
      ilike(user.displayUsername, term),
    );

    if (search) {
      conditions.push(search);
    }
  }

  return db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      username: user.username,
      displayUsername: user.displayUsername,
      banned: user.banned,
      program: studentProfiles.program,
      yearLevel: studentProfiles.yearLevel,
      section: studentProfiles.section,
      activeLoanCount: sql<number>`(
        select count(*)::int from loans
        where student_id = "user"."id" and status = 'active'
      )`,
      overdueCount: sql<number>`(
        select count(*)::int from loans
        where student_id = "user"."id" and status = 'active' and due_at < now()
      )`,
      unresolvedCount: sql<number>`(
        select count(*)::int from loans
        where student_id = "user"."id"
          and status in ('lost', 'damaged') and resolved_at is null
      )`,
    })
    .from(user)
    .leftJoin(studentProfiles, eq(studentProfiles.userId, user.id))
    .where(and(...conditions))
    .orderBy(user.name)
    .limit(50);
}

export async function getStudentDetail(studentId: string) {
  const account = await getStudentAccount(db, studentId);

  if (!account) {
    return null;
  }

  const [borrowingState, history] = await Promise.all([
    loadBorrowingState(db, studentId, new Date()),
    getStudentLoanHistory(studentId),
  ]);

  return { account, borrowingState, history };
}
