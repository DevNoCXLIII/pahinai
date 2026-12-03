"use server";

import { z } from "zod";
import { requireRole } from "@/lib/session";
import {
  type CirculationMode,
  listCirculationCopies,
  searchCirculationBooks,
  searchCirculationStudents,
} from "@/server/circulation-search";

const modeSchema = z.enum(["checkout", "return"]);
const querySchema = z.string().trim().min(1).max(200);

export async function searchCirculationBooksAction(
  mode: CirculationMode,
  query: string,
) {
  await requireRole("librarian");
  const parsed = querySchema.safeParse(query);
  if (!parsed.success || !modeSchema.safeParse(mode).success) return [];
  return searchCirculationBooks(mode, parsed.data);
}

export async function listCirculationCopiesAction(
  mode: CirculationMode,
  bookId: string,
  query: string,
) {
  await requireRole("librarian");
  const parsed = querySchema.safeParse(query);
  if (
    !parsed.success ||
    !modeSchema.safeParse(mode).success ||
    !z.uuid().safeParse(bookId).success
  ) {
    return [];
  }
  return listCirculationCopies(mode, bookId, parsed.data);
}

export async function searchCirculationStudentsAction(query: string) {
  await requireRole("librarian");
  const parsed = querySchema.safeParse(query);
  if (!parsed.success) return [];
  return searchCirculationStudents(parsed.data);
}
