import { describe, expect, it } from "vitest";
import { localDateKey, reminderDedupeKey, reminderForLoan } from "./reminders";

describe("reminder timing", () => {
  it("flags a due-soon loan and an overdue loan", () => {
    const dueAt = new Date("2026-01-15T15:59:59.999Z");

    expect(
      reminderForLoan({
        dueAt,
        now: new Date("2026-01-12T00:00:00.000Z"),
      }),
    ).toBe("due_soon");

    expect(
      reminderForLoan({
        dueAt,
        now: new Date("2026-01-16T00:00:00.000Z"),
      }),
    ).toBe("overdue");
  });

  it("does not remind too early", () => {
    expect(
      reminderForLoan({
        dueAt: new Date("2026-01-15T15:59:59.999Z"),
        now: new Date("2026-01-11T00:00:00.000Z"),
      }),
    ).toBeNull();
  });

  it("keys due-soon reminders by the due date, so a renewal gets a fresh reminder", () => {
    const loanId = "loan-1";
    const dueAt = new Date("2026-01-15T15:59:59.999Z");
    const renewedDueAt = new Date("2026-01-29T15:59:59.999Z");
    const now = new Date("2026-01-12T00:00:00.000Z");

    const first = reminderDedupeKey({
      loanId,
      kind: "due_soon",
      dueAt,
      now,
    });
    const second = reminderDedupeKey({
      loanId,
      kind: "due_soon",
      dueAt: renewedDueAt,
      now,
    });

    expect(first).not.toBe(second);
  });

  it("keys overdue reminders by elapsed seven-day buckets", () => {
    const loanId = "loan-1";
    const dueAt = new Date("2026-01-15T15:59:59.999Z");
    const firstWeek = reminderDedupeKey({
      loanId,
      kind: "overdue",
      dueAt,
      now: new Date("2026-01-16T00:00:00.000Z"),
    });
    const sameWeek = reminderDedupeKey({
      loanId,
      kind: "overdue",
      dueAt,
      now: new Date("2026-01-18T00:00:00.000Z"),
    });
    const nextWeek = reminderDedupeKey({
      loanId,
      kind: "overdue",
      dueAt,
      now: new Date("2026-01-23T00:00:00.000Z"),
    });

    expect(firstWeek).toBe(sameWeek);
    expect(firstWeek).not.toBe(nextWeek);
  });

  it("does not send twice when an overdue loan crosses a calendar week", () => {
    const loanId = "loan-1";
    const dueAt = new Date("2026-01-17T15:59:59.999Z"); // Saturday, Manila
    const sunday = reminderDedupeKey({
      loanId,
      kind: "overdue",
      dueAt,
      now: new Date("2026-01-18T00:00:00.000Z"),
    });
    const monday = reminderDedupeKey({
      loanId,
      kind: "overdue",
      dueAt,
      now: new Date("2026-01-19T00:00:00.000Z"),
    });

    expect(sunday).toBe(monday);
  });

  it("formats local date keys in Manila", () => {
    const instant = new Date("2026-01-15T16:30:00.000Z");

    expect(localDateKey(instant)).toBe("2026-01-16");
  });
});
