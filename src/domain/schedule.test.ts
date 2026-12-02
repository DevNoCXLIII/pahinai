import { describe, expect, it } from "vitest";
import { nextDailyRun } from "./schedule";

describe("daily schedule", () => {
  it("returns the next 08:00 Manila run when the day has not started", () => {
    const now = new Date("2026-01-01T00:00:00.000Z"); // 08:00 Manila
    const next = nextDailyRun(now, 8);

    expect(next.toISOString()).toBe("2026-01-02T00:00:00.000Z");
  });

  it("returns the same day when the run is still ahead", () => {
    const now = new Date("2026-01-01T23:30:00.000Z"); // 07:30 Manila on Jan 2
    const next = nextDailyRun(now, 8);

    expect(next.toISOString()).toBe("2026-01-02T00:00:00.000Z");
  });

  it("keeps the schedule in Manila across the UTC date boundary", () => {
    const now = new Date("2026-01-01T15:00:00.000Z"); // 23:00 Manila
    const next = nextDailyRun(now, 8);

    expect(next.toISOString()).toBe("2026-01-02T00:00:00.000Z");
  });
});
