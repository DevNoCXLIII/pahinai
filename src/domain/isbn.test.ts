import { describe, expect, it } from "vitest";
import { isValidIsbn, normalizeIsbn } from "./isbn";

describe("ISBN handling", () => {
  it("normalizes hyphens, spaces, and case", () => {
    expect(normalizeIsbn(" 978-0-306-40615-7 ")).toBe("9780306406157");
    expect(normalizeIsbn("0-306-40615-x")).toBe("030640615X");
  });

  it("accepts valid ISBN-10 and ISBN-13 values", () => {
    expect(isValidIsbn("0-306-40615-2")).toBe(true);
    expect(isValidIsbn("978-0-306-40615-7")).toBe(true);
  });

  it("rejects bad checksums and malformed values", () => {
    expect(isValidIsbn("0-306-40615-3")).toBe(false);
    expect(isValidIsbn("978-0-306-40615-8")).toBe(false);
    expect(isValidIsbn("not-an-isbn")).toBe(false);
    expect(isValidIsbn("12345")).toBe(false);
  });
});
