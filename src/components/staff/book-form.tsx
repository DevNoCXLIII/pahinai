"use client";

import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import {
  createBookAction,
  lookupIsbnAction,
  updateBookAction,
} from "@/app/actions/staff";
import { BookCover } from "@/components/staff/book-cover";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type BookFormProps = {
  mode: "create" | "edit";
  book?: {
    id: string;
    title: string;
    authors: string[];
    isbn: string | null;
    publisher: string | null;
    publishedYear: number | null;
    description: string | null;
    coverUrl: string | null;
    tags: string[];
  };
};

type Fields = {
  isbn: string;
  title: string;
  authors: string;
  publisher: string;
  publishedYear: string;
  tags: string;
  coverUrl: string;
  description: string;
};

export function BookForm({ mode, book }: BookFormProps) {
  const [state, formAction, pending] = useActionState(
    mode === "create" ? createBookAction : updateBookAction,
    {},
  );
  const [fields, setFields] = useState<Fields>({
    isbn: book?.isbn ?? "",
    title: book?.title ?? "",
    authors: book?.authors.join(", ") ?? "",
    publisher: book?.publisher ?? "",
    publishedYear: book?.publishedYear ? String(book.publishedYear) : "",
    tags: book?.tags.join(", ") ?? "",
    coverUrl: book?.coverUrl ?? "",
    description: book?.description ?? "",
  });
  const [copies, setCopies] = useState("1");
  const [lookupMessage, setLookupMessage] = useState<string | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupPending, startLookup] = useTransition();

  function setField(key: keyof Fields, value: string) {
    setFields((current) => ({ ...current, [key]: value }));
  }

  function lookup() {
    setLookupError(null);
    setLookupMessage(null);

    startLookup(async () => {
      const result = await lookupIsbnAction(fields.isbn);

      if ("book" in result && result.book) {
        const found = result.book;
        setFields((current) => ({
          ...current,
          title: found.title,
          authors: found.authors.join(", "),
          publisher: found.publisher ?? "",
          publishedYear: found.publishedYear ? String(found.publishedYear) : "",
          tags: found.tags.join(", "),
          coverUrl: found.coverUrl ?? "",
          description: found.description ?? "",
        }));
        setLookupMessage(
          "Filled from Open Library. Review the details before saving.",
        );
        return;
      }

      setLookupError(result.error ?? "No record found.");
    });
  }

  return (
    <form action={formAction} className="space-y-8">
      {mode === "edit" && book ? (
        <input type="hidden" name="bookId" value={book.id} />
      ) : null}

      {state.error ? <FormMessage>{state.error}</FormMessage> : null}
      {state.success ? (
        <FormMessage tone="success">{state.success}</FormMessage>
      ) : null}
      {state.duplicateBookId ? (
        <p className="text-sm text-muted">
          <Link
            href={`/staff/catalog/${state.duplicateBookId}`}
            className="text-accent underline decoration-line underline-offset-4"
          >
            Open the existing book and add copies there
          </Link>
          .
        </p>
      ) : null}

      <section className="space-y-5">
        <div>
          <h2 className="font-display text-2xl text-ink">Identification</h2>
          <p className="mt-1 text-sm text-muted">
            ISBN is optional, but it prevents duplicate catalog records.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-[1fr_auto] sm:items-end">
          <Field
            label="ISBN"
            htmlFor="isbn"
            hint="Lookup fills the title, authors, publisher, year, cover, and tags."
          >
            <Input
              id="isbn"
              name="isbn"
              value={fields.isbn}
              onChange={(event) => setField("isbn", event.target.value)}
              aria-describedby="isbn-hint"
              className="scanner-input"
            />
          </Field>
          <Button
            type="button"
            variant="secondary"
            onClick={lookup}
            disabled={lookupPending || !fields.isbn.trim()}
          >
            {lookupPending ? "Looking up…" : "Look up ISBN"}
          </Button>
        </div>

        {lookupMessage ? (
          <FormMessage tone="success">{lookupMessage}</FormMessage>
        ) : null}
        {lookupError ? <FormMessage>{lookupError}</FormMessage> : null}

        <Field label="Title" htmlFor="title">
          <Input
            id="title"
            name="title"
            value={fields.title}
            onChange={(event) => setField("title", event.target.value)}
            required
          />
        </Field>

        <Field
          label="Authors"
          htmlFor="authors"
          hint="Separate multiple authors with commas."
        >
          <Input
            id="authors"
            name="authors"
            value={fields.authors}
            onChange={(event) => setField("authors", event.target.value)}
            aria-describedby="authors-hint"
          />
        </Field>
      </section>

      <section className="space-y-5 border-t border-line pt-6">
        <h2 className="font-display text-2xl text-ink">Publication</h2>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Publisher" htmlFor="publisher">
            <Input
              id="publisher"
              name="publisher"
              value={fields.publisher}
              onChange={(event) => setField("publisher", event.target.value)}
            />
          </Field>

          <Field label="Published year" htmlFor="publishedYear">
            <Input
              id="publishedYear"
              name="publishedYear"
              type="number"
              min={1000}
              max={2100}
              value={fields.publishedYear}
              onChange={(event) =>
                setField("publishedYear", event.target.value)
              }
            />
          </Field>
        </div>

        <Field
          label="Tags"
          htmlFor="tags"
          hint="Genres or subjects, separated by commas. These feed future recommendations."
        >
          <Input
            id="tags"
            name="tags"
            value={fields.tags}
            onChange={(event) => setField("tags", event.target.value)}
            aria-describedby="tags-hint"
          />
        </Field>
      </section>

      <section className="space-y-5 border-t border-line pt-6">
        <h2 className="font-display text-2xl text-ink">
          Description and cover
        </h2>

        <div className="grid gap-5 sm:grid-cols-[1fr_140px]">
          <div className="space-y-5">
            <Field label="Cover URL" htmlFor="coverUrl">
              <Input
                id="coverUrl"
                name="coverUrl"
                type="url"
                value={fields.coverUrl}
                onChange={(event) => setField("coverUrl", event.target.value)}
              />
            </Field>

            <Field label="Description" htmlFor="description">
              <Textarea
                id="description"
                name="description"
                value={fields.description}
                onChange={(event) =>
                  setField("description", event.target.value)
                }
                rows={5}
              />
            </Field>
          </div>

          <div>
            <p className="mb-1.5 text-sm font-medium text-ink">Preview</p>
            <BookCover
              title={fields.title || "Untitled"}
              coverUrl={fields.coverUrl || null}
            />
          </div>
        </div>
      </section>

      {mode === "create" ? (
        <section className="space-y-5 border-t border-line pt-6">
          <h2 className="font-display text-2xl text-ink">Copies</h2>
          <div className="max-w-48">
            <Field
              label="Copies to add"
              htmlFor="copies"
              hint="Codes are generated automatically."
            >
              <Select
                id="copies"
                name="copies"
                value={copies}
                onChange={(event) => setCopies(event.target.value)}
                aria-describedby="copies-hint"
              >
                {Array.from({ length: 10 }, (_, index) => index + 1).map(
                  (count) => (
                    <option key={count} value={count}>
                      {count}
                    </option>
                  ),
                )}
              </Select>
            </Field>
          </div>
        </section>
      ) : null}

      <div className="border-t border-line pt-6">
        <Button type="submit" disabled={pending}>
          {pending
            ? "Saving…"
            : mode === "create"
              ? "Add book to catalog"
              : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
