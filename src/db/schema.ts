import { sql } from "drizzle-orm";
import {
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth-schema";

export * from "./auth-schema";

export const copyStatus = pgEnum("copy_status", [
  "available",
  "on_loan",
  "lost",
  "damaged",
  "withdrawn",
]);

export const loanStatus = pgEnum("loan_status", [
  "active",
  "returned",
  "lost",
  "damaged",
]);

export const emailKind = pgEnum("email_kind", [
  "setup_link",
  "password_reset",
  "due_soon",
  "overdue",
]);

export const emailStatus = pgEnum("email_status", ["sent", "logged", "failed"]);

export const books = pgTable(
  "books",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: text("title").notNull(),
    authors: text("authors").array().notNull().default(sql`'{}'::text[]`),
    isbn: text("isbn").unique(),
    publisher: text("publisher"),
    publishedYear: integer("published_year"),
    description: text("description"),
    coverUrl: text("cover_url"),
    tags: text("tags").array().notNull().default(sql`'{}'::text[]`),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    createdBy: text("created_by")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("books_title_idx").on(table.title),
    index("books_isbn_idx").on(table.isbn),
    index("books_tags_idx").using("gin", table.tags),
  ],
);

export const copies = pgTable(
  "copies",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bookId: uuid("book_id")
      .notNull()
      .references(() => books.id, { onDelete: "restrict" }),
    code: text("code").notNull().unique(),
    status: copyStatus("status").notNull().default("available"),
    addedBy: text("added_by")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    withdrawnAt: timestamp("withdrawn_at", { withTimezone: true }),
  },
  (table) => [
    index("copies_book_idx").on(table.bookId),
    index("copies_status_idx").on(table.status),
  ],
);

export const studentProfiles = pgTable("student_profiles", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  program: text("program").notNull(),
  yearLevel: integer("year_level").notNull(),
  section: text("section"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const loans = pgTable(
  "loans",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    copyId: uuid("copy_id")
      .notNull()
      .references(() => copies.id, { onDelete: "restrict" }),
    studentId: text("student_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    checkedOutBy: text("checked_out_by")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    checkedOutAt: timestamp("checked_out_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    dueAt: timestamp("due_at", { withTimezone: true }).notNull(),
    returnedAt: timestamp("returned_at", { withTimezone: true }),
    returnedBy: text("returned_by").references(() => user.id, {
      onDelete: "restrict",
    }),
    renewalCount: integer("renewal_count").notNull().default(0),
    lastRenewedBy: text("last_renewed_by").references(() => user.id, {
      onDelete: "restrict",
    }),
    lastRenewedAt: timestamp("last_renewed_at", { withTimezone: true }),
    status: loanStatus("status").notNull().default("active"),
    overrideReason: text("override_reason"),
    resolutionNote: text("resolution_note"),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    resolvedBy: text("resolved_by").references(() => user.id, {
      onDelete: "restrict",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("loans_student_status_idx").on(table.studentId, table.status),
    index("loans_due_status_idx").on(table.dueAt, table.status),
    index("loans_copy_idx").on(table.copyId),
  ],
);

export const emailLog = pgTable(
  "email_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    kind: emailKind("kind").notNull(),
    recipient: text("recipient").notNull(),
    subject: text("subject").notNull(),
    status: emailStatus("status").notNull(),
    providerId: text("provider_id"),
    url: text("url"),
    dedupeKey: text("dedupe_key").unique(),
    error: text("error"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("email_log_user_idx").on(table.userId),
    index("email_log_dedupe_idx").on(table.dedupeKey),
  ],
);
