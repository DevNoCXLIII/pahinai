import { describe, expect, it } from "vitest";
import {
  formatCopyCode,
  isGeneratedCopyCode,
  normalizeCopyCode,
} from "./copy-codes";

describe("copy codes", () => {
  it("formats a zero-padded sequence", () => {
    expect(formatCopyCode(1)).toBe("PAH-000001");
    expect(formatCopyCode(42)).toBe("PAH-000042");
    expect(formatCopyCode(999999)).toBe("PAH-999999");
  });

  it("rejects invalid sequences", () => {
    expect(() => formatCopyCode(0)).toThrow();
    expect(() => formatCopyCode(-1)).toThrow();
    expect(() => formatCopyCode(1.5)).toThrow();
  });

  it("recognizes generated codes", () => {
    expect(isGeneratedCopyCode("PAH-000001")).toBe(true);
    expect(isGeneratedCopyCode("PAH-1")).toBe(false);
    expect(isGeneratedCopyCode("ACCESSION-000001")).toBe(false);
  });

  it("normalizes manually entered codes", () => {
    expect(normalizeCopyCode("  pah-000001 ")).toBe("PAH-000001");
  });
});
