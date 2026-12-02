import { formatInTimeZone } from "date-fns-tz";
import { isDueSoon, isOverdue, LIBRARY_TIME_ZONE } from "@/domain/borrowing";

const WEEK_MS = 7 * 86_400_000;

export type ReminderKind = "due_soon" | "overdue";

export function localDateKey(date: Date, timeZone = LIBRARY_TIME_ZONE) {
  return formatInTimeZone(date, timeZone, "yyyy-MM-dd");
}

export function reminderForLoan({
  dueAt,
  now,
  timeZone = LIBRARY_TIME_ZONE,
}: {
  dueAt: Date;
  now: Date;
  timeZone?: string;
}): ReminderKind | null {
  if (isOverdue(dueAt, now)) {
    return "overdue";
  }

  if (isDueSoon(dueAt, now, timeZone)) {
    return "due_soon";
  }

  return null;
}

export function reminderDedupeKey({
  loanId,
  kind,
  dueAt,
  now,
  timeZone = LIBRARY_TIME_ZONE,
}: {
  loanId: string;
  kind: ReminderKind;
  dueAt: Date;
  now: Date;
  timeZone?: string;
}) {
  if (kind === "due_soon") {
    return `due-soon:${loanId}:${localDateKey(dueAt, timeZone)}`;
  }

  const overdueWeeks = Math.floor((now.getTime() - dueAt.getTime()) / WEEK_MS);
  return `overdue:${loanId}:week-${overdueWeeks}`;
}
