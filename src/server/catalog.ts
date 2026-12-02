import { and, eq, ilike, inArray, isNull, ne, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { books, copies, loans } from "@/db/schema";
import { formatCopyCode, normalizeCopyCode } from "@/domain/copy-codes";
import { isValidIsbn, normalizeIsbn } from "@/domain/isbn";
import { AppError } from "@/server/errors";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

export type BookInput = {
  title: string;
  authors: string[];
  isbn?: string | null;
  publisher?: string | null;
  publishedYear?: number | null;
  description?: string | null;
  coverUrl?: string | null;
  tags: string[];
};

export type AddCopiesInput = {
  bookId: string;
  count: number;
  addedBy: string;
  codes?: string[];
};

export async function createBook(input: BookInput, librarianId: string) {
  const values = bookValues(input);

  if (values.isbn) {
    const existing = await findBookByIsbn(values.isbn);

    if (existing) {
      throw new AppError(
        "duplicate_isbn",
        "This ISBN is already in the catalog. Add copies to the existing book instead.",
        { bookId: existing.id, title: existing.title },
      );
    }
  }

  const [book] = await db
    .insert(books)
    .values({ ...values, createdBy: librarianId })
    .returning();

  return book;
}

export async function updateBook(bookId: string, input: BookInput) {
  const values = bookValues(input);
  const [existing] = await db
    .select({ id: books.id })
    .from(books)
    .where(eq(books.id, bookId))
    .limit(1);

  if (!existing) {
    throw new AppError("book_not_found", "This book is not in the catalog.");
  }

  if (values.isbn) {
    const duplicate = await db
      .select({ id: books.id, title: books.title })
      .from(books)
      .where(and(eq(books.isbn, values.isbn), ne(books.id, bookId)))
      .limit(1);

    if (duplicate.length > 0) {
      throw new AppError(
        "duplicate_isbn",
        "Another book already uses this ISBN.",
        { bookId: duplicate[0].id, title: duplicate[0].title },
      );
    }
  }

  const [book] = await db
    .update(books)
    .set({ ...values, updatedAt: new Date() })
    .where(eq(books.id, bookId))
    .returning();

  return book;
}

export async function findBookByIsbn(rawIsbn: string) {
  const isbn = normalizeIsbn(rawIsbn);

  if (!isValidIsbn(isbn)) {
    return null;
  }

  const [book] = await db
    .select()
    .from(books)
    .where(eq(books.isbn, isbn))
    .limit(1);

  return book ?? null;
}

export async function listCatalog(query?: string) {
  const term = query?.trim() ? `%${query.trim()}%` : null;
  const conditions = [isNull(books.archivedAt)];

  if (term) {
    const search = or(
      ilike(books.title, term),
      ilike(books.isbn, term),
      sql`array_to_string(${books.authors}, ' ') ilike ${term}`,
      sql`array_to_string(${books.tags}, ' ') ilike ${term}`,
    );

    if (search) {
      conditions.push(search);
    }
  }

  return db
    .select({
      id: books.id,
      title: books.title,
      authors: books.authors,
      isbn: books.isbn,
      coverUrl: books.coverUrl,
      tags: books.tags,
      archivedAt: books.archivedAt,
      totalCopies: sql<number>`(
        select count(*)::int from copies
        where book_id = "books"."id" and status <> 'withdrawn'
      )`,
      availableCopies: sql<number>`(
        select count(*)::int from copies
        where book_id = "books"."id" and status = 'available'
      )`,
    })
    .from(books)
    .where(and(...conditions))
    .orderBy(books.title)
    .limit(100);
}

export async function findCopyByCode(code: string) {
  const [copy] = await db
    .select({
      id: copies.id,
      code: copies.code,
      status: copies.status,
      bookId: copies.bookId,
      bookTitle: books.title,
    })
    .from(copies)
    .innerJoin(books, eq(books.id, copies.bookId))
    .where(eq(copies.code, code.trim().toUpperCase()))
    .limit(1);

  return copy ?? null;
}

export async function getBookWithCopies(bookId: string) {
  const [book] = await db
    .select()
    .from(books)
    .where(eq(books.id, bookId))
    .limit(1);

  if (!book) {
    return null;
  }

  const copyRows = await db
    .select()
    .from(copies)
    .where(eq(copies.bookId, bookId))
    .orderBy(copies.code);

  return { ...book, copies: copyRows };
}

export async function addCopies(input: AddCopiesInput) {
  if (!Number.isInteger(input.count) || input.count < 1 || input.count > 100) {
    throw new AppError(
      "invalid_copy_count",
      "Add between 1 and 100 copies at a time.",
    );
  }

  return db.transaction(async (tx) => {
    const [book] = await tx
      .select({ id: books.id, archivedAt: books.archivedAt })
      .from(books)
      .where(eq(books.id, input.bookId))
      .limit(1);

    if (!book) {
      throw new AppError("book_not_found", "This book is not in the catalog.");
    }

    if (book.archivedAt) {
      throw new AppError(
        "book_archived",
        "This book is archived. Restore it before adding copies.",
      );
    }

    const manualCodes = (input.codes ?? [])
      .map((code) => normalizeCopyCode(code))
      .filter(Boolean);

    if (manualCodes.length > 0) {
      const existing = await tx
        .select({ code: copies.code })
        .from(copies)
        .where(inArray(copies.code, manualCodes));

      if (existing.length > 0) {
        throw new AppError(
          "copy_code_taken",
          `Copy code already in use: ${existing.map((copy) => copy.code).join(", ")}`,
        );
      }
    }

    const created = [];

    for (let index = 0; index < input.count; index += 1) {
      const code = manualCodes[index] ?? (await allocateCopyCode(tx));
      const [copy] = await tx
        .insert(copies)
        .values({
          bookId: input.bookId,
          code,
          status: "available",
          addedBy: input.addedBy,
        })
        .returning();

      created.push(copy);
    }

    return created;
  });
}

export async function withdrawCopy(copyId: string) {
  return db.transaction(async (tx) => {
    const [copy] = await tx
      .select({ id: copies.id, status: copies.status })
      .from(copies)
      .where(eq(copies.id, copyId))
      .for("update");

    if (!copy) {
      throw new AppError("copy_not_found", "This copy does not exist.");
    }

    if (copy.status === "on_loan") {
      throw new AppError(
        "copy_on_loan",
        "Return this copy before withdrawing it.",
      );
    }

    if (copy.status === "withdrawn") {
      return copy;
    }

    const [updated] = await tx
      .update(copies)
      .set({
        status: "withdrawn",
        withdrawnAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(copies.id, copyId))
      .returning();

    return updated;
  });
}

export async function archiveBook(bookId: string) {
  return db.transaction(async (tx) => {
    const [book] = await tx
      .select({ id: books.id, archivedAt: books.archivedAt })
      .from(books)
      .where(eq(books.id, bookId))
      .for("update");

    if (!book) {
      throw new AppError("book_not_found", "This book is not in the catalog.");
    }

    if (book.archivedAt) {
      return book;
    }

    const activeLoans = await tx
      .select({ id: loans.id })
      .from(loans)
      .innerJoin(copies, eq(copies.id, loans.copyId))
      .where(and(eq(copies.bookId, bookId), eq(loans.status, "active")))
      .limit(1);

    if (activeLoans.length > 0) {
      throw new AppError(
        "book_has_active_loans",
        "This book still has copies on loan.",
      );
    }

    const [updated] = await tx
      .update(books)
      .set({ archivedAt: new Date(), updatedAt: new Date() })
      .where(eq(books.id, bookId))
      .returning();

    return updated;
  });
}

async function allocateCopyCode(tx: Transaction) {
  const rows = await tx.execute(
    sql`select nextval('copy_code_seq')::int as value`,
  );
  const row = rows[0] as { value: number | string } | undefined;

  if (!row) {
    throw new AppError(
      "copy_code_failed",
      "Could not allocate a copy code. Try again.",
    );
  }

  return formatCopyCode(Number(row.value));
}

function bookValues(input: BookInput) {
  const title = input.title.trim();

  if (!title) {
    throw new AppError("title_required", "A book needs a title.");
  }

  const rawIsbn = input.isbn?.trim() ?? "";
  const isbn = rawIsbn ? normalizeIsbn(rawIsbn) : null;

  if (isbn && !isValidIsbn(isbn)) {
    throw new AppError(
      "invalid_isbn",
      "That ISBN is not valid. Check the number or leave it blank.",
    );
  }

  if (
    input.publishedYear !== null &&
    input.publishedYear !== undefined &&
    (!Number.isInteger(input.publishedYear) ||
      input.publishedYear < 1000 ||
      input.publishedYear > 2100)
  ) {
    throw new AppError(
      "invalid_published_year",
      "Use a four-digit publication year between 1000 and 2100.",
    );
  }

  return {
    title,
    authors: cleanStrings(input.authors),
    isbn,
    publisher: input.publisher?.trim() || null,
    publishedYear: input.publishedYear ?? null,
    description: input.description?.trim() || null,
    coverUrl: input.coverUrl?.trim() || null,
    tags: cleanStrings(input.tags),
  };
}

function cleanStrings(values: string[]) {
  return Array.from(
    new Set(values.map((value) => value.trim()).filter(Boolean)),
  );
}
