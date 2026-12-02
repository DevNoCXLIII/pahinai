import { addDays } from "date-fns";
import { and, eq, inArray, lte } from "drizzle-orm";
import { db } from "@/db";
import { books, copies, emailLog, loans, user } from "@/db/schema";
import {
  type ReminderKind,
  reminderDedupeKey,
  reminderForLoan,
} from "@/domain/reminders";
import { reminderEmail, sendEmail } from "@/lib/email";
import { logEmailDelivery } from "@/lib/email-log";

type ReminderResult = {
  sent: number;
  skipped: number;
  failed: number;
};

export async function sendDueReminders(
  now = new Date(),
): Promise<ReminderResult> {
  const rows = await db
    .select({
      loanId: loans.id,
      dueAt: loans.dueAt,
      studentId: loans.studentId,
      studentName: user.name,
      email: user.email,
      bookTitle: books.title,
      copyCode: copies.code,
    })
    .from(loans)
    .innerJoin(user, eq(user.id, loans.studentId))
    .innerJoin(copies, eq(copies.id, loans.copyId))
    .innerJoin(books, eq(books.id, copies.bookId))
    .where(and(eq(loans.status, "active"), lte(loans.dueAt, addDays(now, 5))));

  const candidates = rows.flatMap((row) => {
    const kind = reminderForLoan({ dueAt: row.dueAt, now });

    if (!kind) {
      return [];
    }

    return [
      {
        ...row,
        kind,
        dedupeKey: reminderDedupeKey({
          loanId: row.loanId,
          kind,
          dueAt: row.dueAt,
          now,
        }),
      },
    ];
  });

  if (candidates.length === 0) {
    return { sent: 0, skipped: 0, failed: 0 };
  }

  const delivered = await db
    .select({ dedupeKey: emailLog.dedupeKey })
    .from(emailLog)
    .where(
      and(
        inArray(
          emailLog.dedupeKey,
          candidates.map((candidate) => candidate.dedupeKey),
        ),
        inArray(emailLog.status, ["sent", "logged"]),
      ),
    );
  const deliveredKeys = new Set(delivered.map((row) => row.dedupeKey));

  let sent = 0;
  let skipped = 0;
  let failed = 0;

  for (const candidate of candidates) {
    if (deliveredKeys.has(candidate.dedupeKey)) {
      skipped += 1;
      continue;
    }

    const email = reminderEmail({
      kind: candidate.kind as ReminderKind,
      name: candidate.studentName,
      bookTitle: candidate.bookTitle,
      copyCode: candidate.copyCode,
      dueAt: candidate.dueAt,
    });
    const result = await sendEmail({
      to: candidate.email,
      kind: candidate.kind,
      ...email,
    });

    await logEmailDelivery({
      email: candidate.email,
      kind: candidate.kind,
      subject: email.subject,
      result,
      dedupeKey: result.status === "failed" ? undefined : candidate.dedupeKey,
    });

    if (result.status === "failed") {
      failed += 1;
    } else {
      sent += 1;
    }
  }

  return { sent, skipped, failed };
}
