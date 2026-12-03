"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { commaList, numberValue, stringValue } from "@/lib/form-data";
import { lookupIsbn } from "@/lib/open-library";
import { requireRole } from "@/lib/session";
import {
  addCopies,
  archiveBook,
  type BookInput,
  createBook,
  findCopyByCode,
  updateBook,
  withdrawCopy,
} from "@/server/catalog";
import {
  checkoutCopy,
  findActiveLoanByCopyCode,
  getLoanDetails,
  markLoanLostOrDamaged,
  renewLoan,
  resolveLostOrDamagedLoan,
  returnLoan,
} from "@/server/circulation";
import { AppError, userMessage } from "@/server/errors";
import { getStudentByNumber } from "@/server/students";

export type StaffActionState = {
  error?: string;
  success?: string;
};

export type CheckoutActionState = StaffActionState & {
  dueDateError?: string;
};

export type BookFormState = StaffActionState & {
  duplicateBookId?: string;
};

export async function lookupIsbnAction(isbn: string) {
  await requireRole("librarian");

  if (!isbn.trim()) {
    return { error: "Enter an ISBN first." };
  }

  const book = await lookupIsbn(isbn);

  if (!book) {
    return {
      error:
        "No Open Library record was found. Check the ISBN or enter the details manually.",
    };
  }

  return { book };
}

export async function createBookAction(
  _previous: BookFormState,
  formData: FormData,
): Promise<BookFormState> {
  const session = await requireRole("librarian");
  const copies = Math.min(
    Math.max(numberValue(formData, "copies") || 1, 1),
    20,
  );
  let bookId: string;

  try {
    const book = await createBook(parseBookInput(formData), session.user.id);
    bookId = book.id;
  } catch (error) {
    const details =
      error instanceof AppError
        ? (error.details as { bookId?: string } | undefined)
        : undefined;
    return {
      error: userMessage(error),
      duplicateBookId: details?.bookId,
    };
  }

  try {
    await addCopies({
      bookId,
      count: copies,
      addedBy: session.user.id,
    });
  } catch (error) {
    console.error("Book created without copies", error);
    revalidatePath("/staff/catalog");
    redirect(`/staff/catalog/${bookId}?notice=copies-failed`);
  }

  revalidatePath("/staff/catalog");
  redirect(`/staff/catalog/${bookId}?notice=created`);
}

export async function updateBookAction(
  _previous: BookFormState,
  formData: FormData,
): Promise<BookFormState> {
  await requireRole("librarian");
  const bookId = stringValue(formData, "bookId");

  try {
    await updateBook(bookId, parseBookInput(formData));
  } catch (error) {
    return { error: userMessage(error) };
  }

  revalidatePath("/staff/catalog");
  revalidatePath(`/staff/catalog/${bookId}`);
  return { success: "Book details saved." };
}

export async function addCopiesAction(formData: FormData) {
  const session = await requireRole("librarian");
  const bookId = stringValue(formData, "bookId");
  const count = numberValue(formData, "count");
  let error: string | null = null;

  try {
    await addCopies({ bookId, count, addedBy: session.user.id });
  } catch (cause) {
    error = userMessage(cause);
  }

  revalidatePath("/staff/catalog");
  revalidatePath(`/staff/catalog/${bookId}`);
  redirect(
    `/staff/catalog/${bookId}?${error ? `actionError=${encodeURIComponent(error)}` : "notice=copies-added"}`,
  );
}

export async function withdrawCopyAction(formData: FormData) {
  await requireRole("librarian");
  const copyId = stringValue(formData, "copyId");
  const bookId = stringValue(formData, "bookId");
  let error: string | null = null;

  try {
    await withdrawCopy(copyId);
  } catch (cause) {
    error = userMessage(cause);
  }

  revalidatePath("/staff/catalog");
  revalidatePath(`/staff/catalog/${bookId}`);
  redirect(
    `/staff/catalog/${bookId}?${error ? `actionError=${encodeURIComponent(error)}` : "notice=copy-withdrawn"}`,
  );
}

export async function archiveBookAction(formData: FormData) {
  await requireRole("librarian");
  const bookId = stringValue(formData, "bookId");
  let error: string | null = null;

  try {
    await archiveBook(bookId);
  } catch (cause) {
    error = userMessage(cause);
  }

  revalidatePath("/staff/catalog");
  if (error) {
    redirect(
      `/staff/catalog/${bookId}?actionError=${encodeURIComponent(error)}`,
    );
  }

  redirect("/staff/catalog?notice=book-archived");
}

export async function checkoutAction(
  _previous: CheckoutActionState,
  formData: FormData,
): Promise<CheckoutActionState> {
  const session = await requireRole("librarian");
  const copyCode = stringValue(formData, "copyCode");
  const studentNumber = stringValue(formData, "studentNumber");
  const overrideReason = stringValue(formData, "overrideReason");
  const copy = await findCopyByCode(copyCode);

  if (!copy) {
    return { error: `No copy matches ${copyCode || "that code"}.` };
  }

  const studentId =
    stringValue(formData, "studentId") ||
    (await getStudentByNumber(studentNumber))?.id;

  if (!studentId) {
    return { error: `No student matches ${studentNumber || "that number"}.` };
  }

  let loanId: string;

  try {
    const loan = await checkoutCopy({
      copyId: copy.id,
      studentId,
      librarianId: session.user.id,
      overrideReason,
      dueDate: formData.has("dueDate")
        ? stringValue(formData, "dueDate")
        : undefined,
    });
    loanId = loan.id;
  } catch (error) {
    if (error instanceof AppError && error.code === "invalid_due_date") {
      return { dueDateError: error.message };
    }
    return { error: userMessage(error) };
  }

  revalidatePath("/staff");
  revalidatePath("/staff/circulation");
  revalidatePath("/staff/catalog");
  revalidatePath("/staff/loans");
  redirect(`/staff/circulation?notice=checked-out&loan=${loanId}`);
}

export async function returnLoanByIdAction(formData: FormData) {
  const session = await requireRole("librarian");
  const loanId = stringValue(formData, "loanId");
  let error: string | null = null;

  try {
    await returnLoan({ loanId, returnedBy: session.user.id });
  } catch (cause) {
    error = userMessage(cause);
  }

  revalidatePath("/staff");
  revalidatePath("/staff/loans");
  revalidatePath(`/staff/loans/${loanId}`);
  redirect(
    `/staff/loans/${loanId}?${error ? `actionError=${encodeURIComponent(error)}` : "notice=returned"}`,
  );
}

export async function returnAction(
  _previous: StaffActionState,
  formData: FormData,
): Promise<StaffActionState> {
  const session = await requireRole("librarian");
  const copyCode = stringValue(formData, "copyCode");
  const loanId = stringValue(formData, "loanId");
  if (loanId && !z.uuid().safeParse(loanId).success) {
    return { error: "Choose a copy to return." };
  }

  const loan = loanId
    ? await getLoanDetails(loanId)
    : await findActiveLoanByCopyCode(copyCode);

  if (!loan) {
    return {
      error: copyCode
        ? `No active loan matches ${copyCode}.`
        : "Choose a copy with an active loan.",
    };
  }

  try {
    await returnLoan({
      loanId: loan.id,
      returnedBy: session.user.id,
    });
  } catch (error) {
    return { error: userMessage(error) };
  }

  revalidatePath("/staff");
  revalidatePath("/staff/circulation");
  revalidatePath("/staff/catalog");
  revalidatePath("/staff/loans");
  redirect(
    `/staff/circulation?notice=returned&loan=${loan.id}&copy=${encodeURIComponent(loan.copyCode)}&title=${encodeURIComponent(loan.bookTitle)}`,
  );
}

export async function renewLoanAction(formData: FormData) {
  const session = await requireRole("librarian");
  const loanId = stringValue(formData, "loanId");
  let error: string | null = null;

  try {
    await renewLoan({ loanId, renewedBy: session.user.id });
  } catch (cause) {
    error = userMessage(cause);
  }

  revalidatePath("/staff");
  revalidatePath("/staff/loans");
  revalidatePath(`/staff/loans/${loanId}`);
  redirect(
    `/staff/loans/${loanId}?${error ? `actionError=${encodeURIComponent(error)}` : "notice=renewed"}`,
  );
}

export async function markLoanLostAction(formData: FormData) {
  await markLoanStatus(formData, "lost");
}

export async function markLoanDamagedAction(formData: FormData) {
  await markLoanStatus(formData, "damaged");
}

export async function resolveLoanAction(
  _previous: StaffActionState,
  formData: FormData,
): Promise<StaffActionState> {
  const session = await requireRole("librarian");
  const loanId = stringValue(formData, "loanId");
  const outcome = stringValue(formData, "outcome");
  const note = stringValue(formData, "note");

  if (outcome !== "returned" && outcome !== "withdrawn") {
    return { error: "Choose whether the copy was returned or withdrawn." };
  }

  try {
    await resolveLostOrDamagedLoan({
      loanId,
      outcome,
      note,
      resolvedBy: session.user.id,
    });
  } catch (error) {
    return { error: userMessage(error) };
  }

  revalidatePath("/staff/loans");
  revalidatePath(`/staff/loans/${loanId}`);
  revalidatePath("/staff/catalog");
  redirect(`/staff/loans/${loanId}?notice=resolved`);
}

async function markLoanStatus(formData: FormData, status: "lost" | "damaged") {
  await requireRole("librarian");
  const loanId = stringValue(formData, "loanId");
  let error: string | null = null;

  try {
    await markLoanLostOrDamaged({ loanId, status });
  } catch (cause) {
    error = userMessage(cause);
  }

  revalidatePath("/staff");
  revalidatePath("/staff/loans");
  revalidatePath(`/staff/loans/${loanId}`);
  revalidatePath("/staff/catalog");
  redirect(
    `/staff/loans/${loanId}?${error ? `actionError=${encodeURIComponent(error)}` : `notice=${status}`}`,
  );
}

function parseBookInput(formData: FormData): BookInput {
  return {
    title: stringValue(formData, "title"),
    authors: commaList(stringValue(formData, "authors")),
    isbn: stringValue(formData, "isbn") || null,
    publisher: stringValue(formData, "publisher") || null,
    publishedYear: numberValue(formData, "publishedYear") || null,
    description: stringValue(formData, "description") || null,
    coverUrl: stringValue(formData, "coverUrl") || null,
    tags: commaList(stringValue(formData, "tags")),
  };
}
