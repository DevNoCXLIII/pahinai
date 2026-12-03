import { describe, expect, it } from "vitest";
import {
  calculateDueAt,
  decideBorrowing,
  decideRenewal,
  extendDueAt,
  isDueSoon,
  isOverdue,
  parseCheckoutDueDate,
} from "./borrowing";

const baseBorrowing = {
  accountState: "active" as const,
  activeLoanCount: 0,
  overdueLoanCount: 0,
  unresolvedLoanCount: 0,
  copyState: "available" as const,
};

describe("borrowing eligibility", () => {
  it("allows an active student to take an available copy", () => {
    expect(decideBorrowing(baseBorrowing)).toEqual({
      allowed: true,
      reasons: [],
      requiresOverride: false,
    });
  });

  it("blocks a copy that is not available", () => {
    const decision = decideBorrowing({
      ...baseBorrowing,
      copyState: "on_loan",
    });

    expect(decision.allowed).toBe(false);
    expect(decision.reasons).toContain("copy_not_available");
  });

  it("blocks a deactivated account", () => {
    const decision = decideBorrowing({
      ...baseBorrowing,
      accountState: "deactivated",
    });

    expect(decision.allowed).toBe(false);
    expect(decision.reasons).toContain("account_deactivated");
  });

  it("blocks any student with an overdue loan", () => {
    const decision = decideBorrowing({
      ...baseBorrowing,
      overdueLoanCount: 1,
    });

    expect(decision.allowed).toBe(false);
    expect(decision.reasons).toContain("overdue_loans");
  });

  it("blocks unresolved lost or damaged loans", () => {
    const decision = decideBorrowing({
      ...baseBorrowing,
      unresolvedLoanCount: 2,
    });

    expect(decision.allowed).toBe(false);
    expect(decision.reasons).toContain("unresolved_loans");
  });

  it("requires an override at the three-book limit", () => {
    const decision = decideBorrowing({
      ...baseBorrowing,
      activeLoanCount: 3,
    });

    expect(decision.allowed).toBe(false);
    expect(decision.requiresOverride).toBe(true);
    expect(decision.reasons).toEqual(["loan_limit"]);
  });

  it("allows a limit override with a recorded reason", () => {
    const decision = decideBorrowing({
      ...baseBorrowing,
      activeLoanCount: 3,
      overrideReason: "Faculty project",
    });

    expect(decision.allowed).toBe(true);
    expect(decision.reasons).toEqual([]);
    expect(decision.requiresOverride).toBe(false);
  });

  it("never lets an override bypass an overdue block", () => {
    const decision = decideBorrowing({
      ...baseBorrowing,
      activeLoanCount: 3,
      overdueLoanCount: 1,
      overrideReason: "Please",
    });

    expect(decision.allowed).toBe(false);
    expect(decision.reasons).toContain("overdue_loans");
  });
});

describe("loan dates", () => {
  it("sets the due date to the end of the fifth working day after checkout", () => {
    const checkedOutAt = new Date("2026-01-01T02:00:00.000Z");
    const dueAt = calculateDueAt(checkedOutAt);

    expect(dueAt.toISOString()).toBe("2026-01-08T15:59:59.999Z");
  });

  it("handles a checkout late in the Manila evening", () => {
    const checkedOutAt = new Date("2026-01-15T15:30:00.000Z");
    const dueAt = calculateDueAt(checkedOutAt);

    expect(dueAt.toISOString()).toBe("2026-01-22T15:59:59.999Z");
  });

  it("starts counting on Monday when checkout falls on Saturday in Manila", () => {
    const checkedOutAt = new Date("2026-01-16T16:30:00.000Z");

    expect(calculateDueAt(checkedOutAt).toISOString()).toBe(
      "2026-01-23T15:59:59.999Z",
    );
  });

  it("uses the end of a librarian-selected date in Manila", () => {
    const checkedOutAt = new Date("2026-01-16T16:30:00.000Z");

    expect(
      parseCheckoutDueDate("2026-01-17", checkedOutAt)?.toISOString(),
    ).toBe("2026-01-17T15:59:59.999Z");
  });

  it.each([
    "",
    "2026-01-16",
    "2026-02-30",
    "18 Jan 2026",
  ])("rejects an invalid or past due date (%j)", (dueDate) => {
    const checkedOutAt = new Date("2026-01-16T16:30:00.000Z");

    expect(parseCheckoutDueDate(dueDate, checkedOutAt)).toBeNull();
  });

  it("extends a renewal from the current due date, not from today", () => {
    const dueAt = new Date("2026-01-15T15:59:59.999Z");
    const extended = extendDueAt(dueAt);

    expect(extended.toISOString()).toBe("2026-01-29T15:59:59.999Z");
  });

  it("treats a loan as overdue after the due instant", () => {
    const dueAt = new Date("2026-01-15T15:59:59.999Z");

    expect(isOverdue(dueAt, new Date("2026-01-15T15:59:59.999Z"))).toBe(false);
    expect(isOverdue(dueAt, new Date("2026-01-15T16:00:00.000Z"))).toBe(true);
  });

  it("sends a due-soon reminder three local days before the due date", () => {
    const dueAt = new Date("2026-01-15T15:59:59.999Z");

    expect(isDueSoon(dueAt, new Date("2026-01-12T00:00:00.000Z"))).toBe(true);
    expect(isDueSoon(dueAt, new Date("2026-01-11T00:00:00.000Z"))).toBe(false);
    expect(isDueSoon(dueAt, new Date("2026-01-13T00:00:00.000Z"))).toBe(false);
  });
});

describe("renewal eligibility", () => {
  const dueAt = new Date("2026-01-15T15:59:59.999Z");
  const now = new Date("2026-01-10T00:00:00.000Z");

  it("extends an active loan once", () => {
    const decision = decideRenewal({
      loanStatus: "active",
      dueAt,
      renewalCount: 0,
      accountState: "active",
      now,
    });

    expect(decision.allowed).toBe(true);
    expect(decision.newDueAt?.toISOString()).toBe("2026-01-29T15:59:59.999Z");
  });

  it("blocks a second renewal", () => {
    const decision = decideRenewal({
      loanStatus: "active",
      dueAt,
      renewalCount: 1,
      accountState: "active",
      now,
    });

    expect(decision.allowed).toBe(false);
    expect(decision.reason).toBe("renewal_limit");
  });

  it("blocks renewal of an overdue loan", () => {
    const decision = decideRenewal({
      loanStatus: "active",
      dueAt,
      renewalCount: 0,
      accountState: "active",
      now: new Date("2026-01-16T00:00:00.000Z"),
    });

    expect(decision.allowed).toBe(false);
    expect(decision.reason).toBe("overdue");
  });

  it("blocks renewal for a deactivated account", () => {
    const decision = decideRenewal({
      loanStatus: "active",
      dueAt,
      renewalCount: 0,
      accountState: "deactivated",
      now,
    });

    expect(decision.allowed).toBe(false);
    expect(decision.reason).toBe("account_deactivated");
  });

  it("blocks renewal of a loan that is no longer active", () => {
    const decision = decideRenewal({
      loanStatus: "returned",
      dueAt,
      renewalCount: 0,
      accountState: "active",
      now,
    });

    expect(decision.allowed).toBe(false);
    expect(decision.reason).toBe("loan_not_active");
  });
});
