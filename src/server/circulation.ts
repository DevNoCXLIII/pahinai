import { and, eq, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { books, copies, loans, user } from "@/db/schema";
import {
  type BorrowingBlockReason,
  calculateDueAt,
  decideBorrowing,
  decideRenewal,
  isOverdue,
  MAX_ACTIVE_LOANS,
  parseCheckoutDueDate,
  type RenewalBlockReason,
} from "@/domain/borrowing";
import { AppError } from "@/server/errors";
import { getStudentAccount, loadBorrowingState } from "@/server/students";

export type CheckoutInput = {
  copyId: string;
  studentId: string;
  librarianId: string;
  overrideReason?: string | null;
  dueDate?: string;
  now?: Date;
};

export type ReturnInput = {
  loanId: string;
  returnedBy: string;
  now?: Date;
};

export type RenewInput = {
  loanId: string;
  renewedBy: string;
  now?: Date;
};

export type LostOrDamagedStatus = "lost" | "damaged";
export type ResolutionOutcome = "returned" | "withdrawn";

export async function checkoutCopy(input: CheckoutInput) {
  const now = input.now ?? new Date();
  const dueAt =
    input.dueDate === undefined
      ? calculateDueAt(now)
      : parseCheckoutDueDate(input.dueDate, now);

  if (!dueAt) {
    throw new AppError(
      "invalid_due_date",
      "Choose a valid due date on or after the checkout date.",
    );
  }

  return db.transaction(async (tx) => {
    // Serialize checkouts for one student so two requests cannot both pass the limit.
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtext(${input.studentId})::bigint)`,
    );

    const [copy] = await tx
      .select({
        id: copies.id,
        code: copies.code,
        status: copies.status,
        bookId: copies.bookId,
        archivedAt: books.archivedAt,
      })
      .from(copies)
      .innerJoin(books, eq(books.id, copies.bookId))
      .where(eq(copies.id, input.copyId))
      .for("update");

    if (!copy) {
      throw new AppError("copy_not_found", "This copy does not exist.");
    }

    if (copy.archivedAt) {
      throw new AppError(
        "copy_not_available",
        "This book is archived and cannot be checked out.",
      );
    }

    if (copy.status !== "available") {
      throw new AppError(
        "copy_not_available",
        "This copy is not available for checkout.",
      );
    }

    const student = await getStudentAccount(tx, input.studentId);

    if (!student) {
      throw new AppError(
        "student_not_found",
        "No student account matches this borrower.",
      );
    }

    if (!student.hasProfile) {
      throw new AppError(
        "student_incomplete",
        "This student record is missing program and year level.",
      );
    }

    const state = await loadBorrowingState(tx, input.studentId, now);
    const limitReached = state.activeLoanCount >= MAX_ACTIVE_LOANS;
    const overrideReason = input.overrideReason?.trim() || null;
    const decision = decideBorrowing({
      accountState: student.accountState,
      activeLoanCount: state.activeLoanCount,
      overdueLoanCount: state.overdueLoanCount,
      unresolvedLoanCount: state.unresolvedLoanCount,
      copyState: copy.status,
      overrideReason,
    });

    if (!decision.allowed) {
      throw new AppError(
        "borrowing_blocked",
        borrowingMessage(decision.reasons),
        { reasons: decision.reasons },
      );
    }

    const [loan] = await tx
      .insert(loans)
      .values({
        copyId: copy.id,
        studentId: student.id,
        checkedOutBy: input.librarianId,
        checkedOutAt: now,
        dueAt,
        overrideReason: limitReached ? overrideReason : null,
      })
      .returning();

    await tx
      .update(copies)
      .set({ status: "on_loan", updatedAt: now })
      .where(eq(copies.id, copy.id));

    return loan;
  });
}

export async function returnLoan(input: ReturnInput) {
  const now = input.now ?? new Date();

  return db.transaction(async (tx) => {
    const [loan] = await tx
      .select()
      .from(loans)
      .where(eq(loans.id, input.loanId))
      .for("update");

    if (!loan) {
      throw new AppError("loan_not_found", "This loan does not exist.");
    }

    if (loan.status !== "active") {
      throw new AppError(
        "loan_not_active",
        "This loan is already closed. Refresh the loan record.",
      );
    }

    const [copy] = await tx
      .select({ id: copies.id, status: copies.status })
      .from(copies)
      .where(eq(copies.id, loan.copyId))
      .for("update");

    if (!copy) {
      throw new AppError("copy_not_found", "This copy no longer exists.");
    }

    if (copy.status === "lost" || copy.status === "damaged") {
      throw new AppError(
        "copy_not_on_loan",
        "This copy is marked lost or damaged. Resolve the case instead of returning it.",
      );
    }

    const [updated] = await tx
      .update(loans)
      .set({
        status: "returned",
        returnedAt: now,
        returnedBy: input.returnedBy,
        updatedAt: now,
      })
      .where(eq(loans.id, loan.id))
      .returning();

    await tx
      .update(copies)
      .set({ status: "available", updatedAt: now })
      .where(eq(copies.id, copy.id));

    return updated;
  });
}

export async function renewLoan(input: RenewInput) {
  const now = input.now ?? new Date();

  return db.transaction(async (tx) => {
    const [loan] = await tx
      .select()
      .from(loans)
      .where(eq(loans.id, input.loanId))
      .for("update");

    if (!loan) {
      throw new AppError("loan_not_found", "This loan does not exist.");
    }

    const student = await getStudentAccount(tx, loan.studentId);

    if (!student) {
      throw new AppError(
        "student_not_found",
        "The student on this loan no longer exists.",
      );
    }

    const decision = decideRenewal({
      loanStatus: loan.status,
      dueAt: loan.dueAt,
      renewalCount: loan.renewalCount,
      accountState: student.accountState,
      now,
    });

    if (!decision.allowed || !decision.newDueAt) {
      throw new AppError("renewal_blocked", renewalMessage(decision.reason), {
        reason: decision.reason,
      });
    }

    const [updated] = await tx
      .update(loans)
      .set({
        dueAt: decision.newDueAt,
        renewalCount: loan.renewalCount + 1,
        lastRenewedBy: input.renewedBy,
        lastRenewedAt: now,
        updatedAt: now,
      })
      .where(eq(loans.id, loan.id))
      .returning();

    return updated;
  });
}

export async function markLoanLostOrDamaged(input: {
  loanId: string;
  status: LostOrDamagedStatus;
  now?: Date;
}) {
  const now = input.now ?? new Date();

  return db.transaction(async (tx) => {
    const [loan] = await tx
      .select()
      .from(loans)
      .where(eq(loans.id, input.loanId))
      .for("update");

    if (!loan) {
      throw new AppError("loan_not_found", "This loan does not exist.");
    }

    if (loan.status !== "active") {
      throw new AppError(
        "loan_not_active",
        "Only an active loan can be marked lost or damaged.",
      );
    }

    const [updated] = await tx
      .update(loans)
      .set({
        status: input.status,
        resolvedAt: null,
        resolvedBy: null,
        resolutionNote: null,
        updatedAt: now,
      })
      .where(eq(loans.id, loan.id))
      .returning();

    await tx
      .update(copies)
      .set({ status: input.status, updatedAt: now })
      .where(eq(copies.id, loan.copyId));

    return updated;
  });
}

export async function resolveLostOrDamagedLoan(input: {
  loanId: string;
  outcome: ResolutionOutcome;
  note: string;
  resolvedBy: string;
  now?: Date;
}) {
  const now = input.now ?? new Date();
  const note = input.note.trim();

  if (!note) {
    throw new AppError(
      "resolution_note_required",
      "Add a note explaining how this case was resolved.",
    );
  }

  if (input.outcome !== "returned" && input.outcome !== "withdrawn") {
    throw new AppError(
      "invalid_resolution",
      "Choose whether the copy was returned or withdrawn.",
    );
  }

  return db.transaction(async (tx) => {
    const [loan] = await tx
      .select()
      .from(loans)
      .where(eq(loans.id, input.loanId))
      .for("update");

    if (!loan) {
      throw new AppError("loan_not_found", "This loan does not exist.");
    }

    if (
      (loan.status !== "lost" && loan.status !== "damaged") ||
      loan.resolvedAt
    ) {
      throw new AppError(
        "invalid_resolution",
        "This lost or damaged case is already resolved.",
      );
    }

    const [updated] = await tx
      .update(loans)
      .set({
        resolvedAt: now,
        resolvedBy: input.resolvedBy,
        resolutionNote: note,
        updatedAt: now,
      })
      .where(eq(loans.id, loan.id))
      .returning();

    if (input.outcome === "returned") {
      await tx
        .update(copies)
        .set({ status: "available", updatedAt: now, withdrawnAt: null })
        .where(eq(copies.id, loan.copyId));
    } else {
      await tx
        .update(copies)
        .set({ status: "withdrawn", withdrawnAt: now, updatedAt: now })
        .where(eq(copies.id, loan.copyId));
    }

    return updated;
  });
}

export async function getOverdueLoans(now = new Date()) {
  return db
    .select({
      id: loans.id,
      dueAt: loans.dueAt,
      checkedOutAt: loans.checkedOutAt,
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
    .where(and(eq(loans.status, "active"), lt(loans.dueAt, now)))
    .orderBy(loans.dueAt);
}

export async function getLoanDetails(loanId: string) {
  const [loan] = await db
    .select({
      id: loans.id,
      status: loans.status,
      dueAt: loans.dueAt,
      checkedOutAt: loans.checkedOutAt,
      returnedAt: loans.returnedAt,
      renewalCount: loans.renewalCount,
      overrideReason: loans.overrideReason,
      resolutionNote: loans.resolutionNote,
      resolvedAt: loans.resolvedAt,
      lastRenewedAt: loans.lastRenewedAt,
      studentId: loans.studentId,
      studentName: user.name,
      studentNumber: user.displayUsername,
      username: user.username,
      copyCode: copies.code,
      copyStatus: copies.status,
      bookId: books.id,
      bookTitle: books.title,
      bookAuthors: books.authors,
    })
    .from(loans)
    .innerJoin(user, eq(user.id, loans.studentId))
    .innerJoin(copies, eq(copies.id, loans.copyId))
    .innerJoin(books, eq(books.id, copies.bookId))
    .where(eq(loans.id, loanId))
    .limit(1);

  return loan ?? null;
}

export async function findActiveLoanByCopyCode(code: string) {
  const [loan] = await db
    .select({
      id: loans.id,
      dueAt: loans.dueAt,
      studentId: loans.studentId,
      copyCode: copies.code,
      bookTitle: books.title,
    })
    .from(copies)
    .innerJoin(
      loans,
      and(eq(loans.copyId, copies.id), eq(loans.status, "active")),
    )
    .innerJoin(books, eq(books.id, copies.bookId))
    .where(eq(copies.code, code.trim().toUpperCase()))
    .limit(1);

  return loan ?? null;
}

export async function isLoanOverdue(loanId: string, now = new Date()) {
  const [loan] = await db
    .select({ dueAt: loans.dueAt, status: loans.status })
    .from(loans)
    .where(eq(loans.id, loanId))
    .limit(1);

  return Boolean(
    loan && loan.status === "active" && isOverdue(loan.dueAt, now),
  );
}

function borrowingMessage(reasons: BorrowingBlockReason[]) {
  const messages: Partial<Record<BorrowingBlockReason, string>> = {
    account_deactivated: "This student account is deactivated.",
    copy_not_available: "This copy is not available for checkout.",
    overdue_loans: "This student has an overdue loan.",
    unresolved_loans: "This student has an unresolved lost or damaged copy.",
    loan_limit: "This student has reached the three-book limit.",
  };

  return reasons
    .map((reason) => messages[reason])
    .filter(Boolean)
    .join(" ");
}

function renewalMessage(reason: RenewalBlockReason | undefined) {
  const messages: Record<RenewalBlockReason, string> = {
    loan_not_active: "This loan is no longer active.",
    account_deactivated: "This student account is deactivated.",
    overdue: "An overdue loan cannot be renewed.",
    renewal_limit: "This loan has already used its one renewal.",
  };

  return reason ? messages[reason] : "This loan cannot be renewed.";
}
