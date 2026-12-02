import { describe, expect, it } from "vitest";
import { isRole, roleHome, roleLabel } from "./roles";

describe("role routing", () => {
  it("sends each role to its home", () => {
    expect(roleHome("admin")).toBe("/admin");
    expect(roleHome("librarian")).toBe("/staff");
    expect(roleHome("student")).toBe("/catalog");
  });

  it("falls back to login for unknown roles", () => {
    expect(roleHome(null)).toBe("/login");
    expect(roleHome("custodian")).toBe("/login");
  });

  it("recognizes only the three defined roles", () => {
    expect(isRole("admin")).toBe(true);
    expect(isRole("librarian")).toBe(true);
    expect(isRole("student")).toBe(true);
    expect(isRole("user")).toBe(false);
  });

  it("labels roles for people, not databases", () => {
    expect(roleLabel("admin")).toBe("Administrator");
    expect(roleLabel("librarian")).toBe("Librarian");
    expect(roleLabel("student")).toBe("Student");
  });
});
