import "server-only";

import { and, eq, ilike, isNotNull, isNull, or } from "drizzle-orm";
import { db } from "@/db";
import { books, copies, loans, user } from "@/db/schema";

export type CirculationMode = "checkout" | "return";

function searchPattern(query: string) {
  return `%${query.replace(/[\\%_]/g, "\\$&")}%`;
}

function studentMatch(pattern: string) {
  return or(
    ilike(user.name, pattern),
    ilike(user.username, pattern),
    ilike(user.displayUsername, pattern),
  );
}

const activeLoan = and(eq(loans.copyId, copies.id), eq(loans.status, "active"));

function copyEligibility(mode: CirculationMode) {
  if (mode === "checkout") {
    return and(eq(copies.status, "available"), isNull(books.archivedAt));
  }

  return and(eq(copies.status, "on_loan"), isNotNull(loans.id));
}

function bookMatch(mode: CirculationMode, query: string) {
  const pattern = searchPattern(query);
  return or(
    ilike(books.title, pattern),
    ilike(copies.code, pattern),
    mode === "return" ? studentMatch(pattern) : undefined,
  );
}

export async function searchCirculationBooks(
  mode: CirculationMode,
  query: string,
) {
  return db
    .selectDistinct({
      id: books.id,
      title: books.title,
      authors: books.authors,
      isbn: books.isbn,
    })
    .from(books)
    .innerJoin(copies, eq(copies.bookId, books.id))
    .leftJoin(loans, activeLoan)
    .leftJoin(user, eq(user.id, loans.studentId))
    .where(and(copyEligibility(mode), bookMatch(mode, query)))
    .orderBy(books.title, books.id)
    .limit(12);
}

export async function listCirculationCopies(
  mode: CirculationMode,
  bookId: string,
  query: string,
) {
  return db
    .select({
      code: copies.code,
      loanId: loans.id,
      studentName: user.name,
      studentNumber: user.displayUsername,
      username: user.username,
    })
    .from(copies)
    .innerJoin(books, eq(books.id, copies.bookId))
    .leftJoin(loans, activeLoan)
    .leftJoin(user, eq(user.id, loans.studentId))
    .where(
      and(eq(books.id, bookId), copyEligibility(mode), bookMatch(mode, query)),
    )
    .orderBy(copies.code);
}

export async function searchCirculationStudents(query: string) {
  return db
    .select({
      id: user.id,
      name: user.name,
      number: user.displayUsername,
      username: user.username,
    })
    .from(user)
    .where(and(eq(user.role, "student"), studentMatch(searchPattern(query))))
    .orderBy(user.name, user.id)
    .limit(12);
}
