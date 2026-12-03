"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import {
  listCirculationCopiesAction,
  searchCirculationBooksAction,
  searchCirculationStudentsAction,
} from "@/app/actions/circulation-search";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import type { CirculationMode } from "@/server/circulation-search";

type SearchResult = {
  id: string;
  label: string;
  detail?: string;
};

function CirculationLookup({
  id,
  name,
  label,
  hint,
  autoFocus,
  search,
  children,
}: {
  id: string;
  name: string;
  label: string;
  hint: string;
  autoFocus?: boolean;
  search: (query: string) => Promise<SearchResult[]>;
  children: (result: SearchResult, query: string) => ReactNode;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<SearchResult>();
  const [results, setResults] = useState<SearchResult[]>();
  const [failed, setFailed] = useState(false);
  const term = query.trim();

  useEffect(() => {
    if (!term || selected) return;

    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        const matches = await search(term);
        if (active) setResults(matches);
      } catch {
        if (active) setFailed(true);
      }
    }, 200);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [term, selected, search]);

  return (
    <div className="space-y-3">
      <Field htmlFor={id} label={label} hint={hint}>
        <Input
          ref={input}
          id={id}
          name={selected ? undefined : name}
          value={selected?.label ?? query}
          onChange={(event) => {
            const nextQuery = event.target.value;
            if (selected || nextQuery.trim() !== term) {
              setResults(undefined);
              setFailed(false);
            }
            setSelected(undefined);
            setQuery(nextQuery);
          }}
          autoComplete="off"
          autoFocus={autoFocus}
          aria-describedby={`${id}-hint`}
          required
        />
      </Field>
      {selected ? (
        children(selected, term)
      ) : term ? (
        <>
          <output className="block text-xs text-muted">
            {failed
              ? "Search is unavailable. Edit your search to try again."
              : results === undefined
                ? "Searching…"
                : results.length === 0
                  ? "No matches. Try a different search."
                  : `${results.length} ${results.length === 1 ? "match" : "matches"}. Select a result.`}
          </output>
          {results?.length ? (
            <ul
              aria-label={`${label} results`}
              className="max-h-52 divide-y divide-line overflow-auto border-y border-line"
            >
              {results.map((result) => (
                <li key={result.id}>
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-auto min-h-10 w-full flex-col items-start gap-0 px-3 py-2 text-left"
                    onClick={() => {
                      setSelected(result);
                      input.current?.focus();
                    }}
                  >
                    <span>{result.label}</span>
                    {result.detail ? (
                      <span className="text-xs text-muted">
                        {result.detail}
                      </span>
                    ) : null}
                  </Button>
                </li>
              ))}
            </ul>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

async function searchBooks(mode: CirculationMode, query: string) {
  const books = await searchCirculationBooksAction(mode, query);
  return books.map((book) => ({
    id: book.id,
    label: book.title,
    detail: [book.authors.join(", "), book.isbn].filter(Boolean).join(" · "),
  }));
}

const searchCheckoutBooks = searchBooks.bind(null, "checkout");
const searchReturnBooks = searchBooks.bind(null, "return");

async function searchStudents(query: string) {
  const students = await searchCirculationStudentsAction(query);
  return students.map((student) => ({
    id: student.id,
    label: student.name,
    detail: student.number ?? student.username ?? undefined,
  }));
}

export function CirculationCopyLookup({ mode }: { mode: CirculationMode }) {
  const returning = mode === "return";

  return (
    <CirculationLookup
      id={returning ? "returnCopyCode" : "copyCode"}
      name="copyCode"
      autoFocus={!returning}
      label={returning ? "Book, copy, or student" : "Book title or copy code"}
      hint={
        returning
          ? "Search by book title, student name, or student number, or scan the copy label."
          : "Search by book title, or scan or enter the copy code."
      }
      search={returning ? searchReturnBooks : searchCheckoutBooks}
    >
      {(book, query) => (
        <CopyOptions mode={mode} bookId={book.id} query={query} />
      )}
    </CirculationLookup>
  );
}

export function CirculationStudentLookup() {
  return (
    <CirculationLookup
      id="studentNumber"
      name="studentNumber"
      label="Student name or number"
      hint="Search by name, or scan or enter the student number."
      search={searchStudents}
    >
      {(student) => (
        <>
          <input type="hidden" name="studentId" value={student.id} />
          {student.detail ? (
            <p className="font-mono text-xs text-muted">{student.detail}</p>
          ) : null}
        </>
      )}
    </CirculationLookup>
  );
}

function CopyOptions({
  mode,
  bookId,
  query,
}: {
  mode: CirculationMode;
  bookId: string;
  query: string;
}) {
  const [copies, setCopies] =
    useState<Awaited<ReturnType<typeof listCirculationCopiesAction>>>();
  const [failed, setFailed] = useState(false);
  const returning = mode === "return";
  const id = returning ? "returnCopySelection" : "checkoutCopySelection";

  useEffect(() => {
    let active = true;
    listCirculationCopiesAction(mode, bookId, query)
      .then((rows) => {
        if (active) setCopies(rows);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [mode, bookId, query]);

  const status = failed
    ? "Could not load copies. Edit the search and try again."
    : copies === undefined
      ? "Loading copies…"
      : copies.length === 0
        ? "No matching copies are eligible. Edit the search and try again."
        : undefined;

  return (
    <Field htmlFor={id} label={returning ? "Copy on loan" : "Available copy"}>
      <Select
        id={id}
        name={returning ? "loanId" : "copyCode"}
        defaultValue=""
        aria-describedby={status ? `${id}-status` : undefined}
        required
      >
        <option value="" disabled>
          Choose a copy
        </option>
        {copies?.map((copy) => (
          <option
            key={copy.loanId ?? copy.code}
            value={copy.loanId ?? copy.code}
          >
            {copy.code}
            {returning
              ? ` · ${[copy.studentName, copy.studentNumber ?? copy.username].filter(Boolean).join(" · ")}`
              : ""}
          </option>
        ))}
      </Select>
      {status ? (
        <output id={`${id}-status`} className="block text-xs text-muted">
          {status}
        </output>
      ) : null}
    </Field>
  );
}
