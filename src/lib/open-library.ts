import { isValidIsbn, normalizeIsbn } from "@/domain/isbn";

const OPEN_LIBRARY_BASE = "https://openlibrary.org";
const OPEN_LIBRARY_HEADERS = {
  "User-Agent": "Pahinai/0.1 (university library catalog)",
};

export type OpenLibraryBook = {
  isbn: string;
  title: string;
  authors: string[];
  publisher?: string;
  publishedYear?: number;
  description?: string;
  coverUrl?: string;
  tags: string[];
};

export type OpenLibraryResponse = {
  title?: string;
  authors?: Array<{ key?: string }>;
  publishers?: string[];
  publish_date?: string;
  description?: string | { value?: string };
  covers?: number[];
  subjects?: string[];
};

export function mapOpenLibraryBook(
  isbn: string,
  data: OpenLibraryResponse,
  authors: string[] = [],
): OpenLibraryBook | null {
  if (!data.title?.trim()) {
    return null;
  }

  const coverId = data.covers?.find((cover) => cover > 0);
  const description =
    typeof data.description === "string"
      ? data.description
      : data.description?.value;
  const tags = Array.from(
    new Set(
      (data.subjects ?? [])
        .map((subject) => subject.trim())
        .filter((subject) => subject.length > 0),
    ),
  ).slice(0, 8);

  return {
    isbn,
    title: data.title.trim(),
    authors: authors.map((author) => author.trim()).filter(Boolean),
    publisher: data.publishers?.[0]?.trim() || undefined,
    publishedYear: extractYear(data.publish_date),
    description: description?.trim() || undefined,
    coverUrl: coverId
      ? `https://covers.openlibrary.org/b/id/${coverId}-L.jpg`
      : undefined,
    tags,
  };
}

export async function lookupIsbn(
  rawIsbn: string,
): Promise<OpenLibraryBook | null> {
  const isbn = normalizeIsbn(rawIsbn);

  if (!isValidIsbn(isbn)) {
    return null;
  }

  try {
    const response = await fetch(`${OPEN_LIBRARY_BASE}/isbn/${isbn}.json`, {
      headers: OPEN_LIBRARY_HEADERS,
      next: { revalidate: 60 * 60 * 24 },
      signal: AbortSignal.timeout(6000),
    });

    if (!response.ok) {
      return null;
    }

    const data = (await response.json()) as OpenLibraryResponse;
    const authors = await Promise.all(
      (data.authors ?? [])
        .slice(0, 5)
        .map((author) => (author.key ? lookupAuthorName(author.key) : null)),
    );

    return mapOpenLibraryBook(
      isbn,
      data,
      authors.filter((author): author is string => Boolean(author)),
    );
  } catch (error) {
    console.error(`Open Library lookup failed for ${isbn}`, error);
    return null;
  }
}

async function lookupAuthorName(key: string) {
  try {
    const response = await fetch(`${OPEN_LIBRARY_BASE}${key}.json`, {
      headers: OPEN_LIBRARY_HEADERS,
      next: { revalidate: 60 * 60 * 24 },
      signal: AbortSignal.timeout(4000),
    });

    if (!response.ok) {
      return null;
    }

    const data = (await response.json()) as { name?: string };
    return data.name?.trim() || null;
  } catch {
    return null;
  }
}

function extractYear(publishDate: string | undefined) {
  const match = publishDate?.match(/\b(1[0-9]{3}|20[0-9]{2})\b/);
  return match ? Number(match[1]) : undefined;
}
