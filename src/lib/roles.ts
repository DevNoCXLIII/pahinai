export const ROLES = ["admin", "librarian", "student"] as const;

export type Role = (typeof ROLES)[number];

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && ROLES.includes(value as Role);
}

export function roleHome(role: string | null | undefined) {
  switch (role) {
    case "admin":
      return "/admin";
    case "librarian":
      return "/staff";
    case "student":
      return "/catalog";
    default:
      return "/login";
  }
}

export function roleLabel(role: string | null | undefined) {
  switch (role) {
    case "admin":
      return "Administrator";
    case "librarian":
      return "Librarian";
    case "student":
      return "Student";
    default:
      return "Account";
  }
}
