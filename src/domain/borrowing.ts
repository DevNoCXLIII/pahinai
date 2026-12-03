import {
  addBusinessDays,
  addDays,
  differenceInCalendarDays,
  startOfDay,
} from "date-fns";
import { fromZonedTime, toZonedTime } from "date-fns-tz";
import { z } from "zod";

export const LIBRARY_TIME_ZONE = "Asia/Manila";
export const LOAN_PERIOD_WORKING_DAYS = 5;
export const RENEWAL_PERIOD_DAYS = 14;
export const MAX_ACTIVE_LOANS = 3;
export const MAX_RENEWALS = 1;
export const DUE_SOON_DAYS = 3;

export type CopyState =
  | "available"
  | "on_loan"
  | "lost"
  | "damaged"
  | "withdrawn";

export type AccountState = "active" | "deactivated";

export type LoanLifecycle = "active" | "returned" | "lost" | "damaged";

export type BorrowingBlockReason =
  | "account_deactivated"
  | "copy_not_available"
  | "overdue_loans"
  | "unresolved_loans"
  | "loan_limit";

export type BorrowingInput = {
  accountState: AccountState;
  activeLoanCount: number;
  overdueLoanCount: number;
  unresolvedLoanCount: number;
  copyState: CopyState;
  overrideReason?: string | null;
  maxActiveLoans?: number;
};

export type BorrowingDecision = {
  allowed: boolean;
  reasons: BorrowingBlockReason[];
  requiresOverride: boolean;
};

export type RenewalBlockReason =
  | "loan_not_active"
  | "account_deactivated"
  | "overdue"
  | "renewal_limit";

export type RenewalInput = {
  loanStatus: LoanLifecycle;
  dueAt: Date;
  renewalCount: number;
  accountState: AccountState;
  now: Date;
};

export type RenewalDecision = {
  allowed: boolean;
  reason?: RenewalBlockReason;
  newDueAt?: Date;
};

export function endOfLocalDay(date: Date) {
  const result = new Date(date);
  result.setHours(23, 59, 59, 999);
  return result;
}

export function calculateDueAt(
  checkedOutAt: Date,
  timeZone = LIBRARY_TIME_ZONE,
  workingDays = LOAN_PERIOD_WORKING_DAYS,
) {
  const local = toZonedTime(checkedOutAt, timeZone);
  return fromZonedTime(
    endOfLocalDay(addBusinessDays(local, workingDays)),
    timeZone,
  );
}

const dueDateSchema = z.iso.date();

export function parseCheckoutDueDate(dueDate: string, checkedOutAt: Date) {
  if (!dueDateSchema.safeParse(dueDate).success) {
    return null;
  }

  const dueAt = fromZonedTime(`${dueDate}T23:59:59.999`, LIBRARY_TIME_ZONE);
  return dueAt >= checkedOutAt ? dueAt : null;
}

export function extendDueAt(
  currentDueAt: Date,
  timeZone = LIBRARY_TIME_ZONE,
  renewalDays = RENEWAL_PERIOD_DAYS,
) {
  const local = toZonedTime(currentDueAt, timeZone);
  return fromZonedTime(addDays(local, renewalDays), timeZone);
}

export function isOverdue(dueAt: Date, now: Date) {
  return now.getTime() > dueAt.getTime();
}

export function isDueSoon(
  dueAt: Date,
  now: Date,
  timeZone = LIBRARY_TIME_ZONE,
) {
  if (isOverdue(dueAt, now)) {
    return false;
  }

  const dueDay = startOfDay(toZonedTime(dueAt, timeZone));
  const today = startOfDay(toZonedTime(now, timeZone));

  return differenceInCalendarDays(dueDay, today) === DUE_SOON_DAYS;
}

export function decideBorrowing(input: BorrowingInput): BorrowingDecision {
  const reasons: BorrowingBlockReason[] = [];
  const limit = input.maxActiveLoans ?? MAX_ACTIVE_LOANS;
  const limitReached = input.activeLoanCount >= limit;
  const hasOverride = Boolean(input.overrideReason?.trim());

  if (input.accountState === "deactivated") {
    reasons.push("account_deactivated");
  }

  if (input.copyState !== "available") {
    reasons.push("copy_not_available");
  }

  if (input.overdueLoanCount > 0) {
    reasons.push("overdue_loans");
  }

  if (input.unresolvedLoanCount > 0) {
    reasons.push("unresolved_loans");
  }

  if (limitReached && !hasOverride) {
    reasons.push("loan_limit");
  }

  return {
    allowed: reasons.length === 0,
    reasons,
    requiresOverride: limitReached && !hasOverride,
  };
}

export function decideRenewal(input: RenewalInput): RenewalDecision {
  if (input.loanStatus !== "active") {
    return { allowed: false, reason: "loan_not_active" };
  }

  if (input.accountState === "deactivated") {
    return { allowed: false, reason: "account_deactivated" };
  }

  if (isOverdue(input.dueAt, input.now)) {
    return { allowed: false, reason: "overdue" };
  }

  if (input.renewalCount >= MAX_RENEWALS) {
    return { allowed: false, reason: "renewal_limit" };
  }

  return {
    allowed: true,
    newDueAt: extendDueAt(input.dueAt),
  };
}
