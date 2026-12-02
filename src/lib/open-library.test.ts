import { describe, expect, it } from "vitest";
import { mapOpenLibraryBook } from "./open-library";

describe("Open Library mapping", () => {
  it("maps the catalog fields and keeps only real cover IDs", () => {
    const book = mapOpenLibraryBook(
      "9780441478125",
      {
        title: "The Left Hand of Darkness",
        publishers: ["Ace Books"],
        publish_date: "March 1969",
        description: { value: "A novel of an ambisexual world." },
        covers: [-1, 12345],
        subjects: [
          "Science fiction",
          "Gender",
          "Science fiction",
          "  ",
          "Anthropology",
        ],
      },
      ["Ursula K. Le Guin"],
    );

    expect(book).toEqual({
      isbn: "9780441478125",
      title: "The Left Hand of Darkness",
      authors: ["Ursula K. Le Guin"],
      publisher: "Ace Books",
      publishedYear: 1969,
      description: "A novel of an ambisexual world.",
      coverUrl: "https://covers.openlibrary.org/b/id/12345-L.jpg",
      tags: ["Science fiction", "Gender", "Anthropology"],
    });
  });

  it("accepts a string description and missing optional fields", () => {
    const book = mapOpenLibraryBook("0306406152", {
      title: "A Small Book",
      description: "A short description.",
    });

    expect(book?.description).toBe("A short description.");
    expect(book?.publisher).toBeUndefined();
    expect(book?.publishedYear).toBeUndefined();
    expect(book?.coverUrl).toBeUndefined();
    expect(book?.tags).toEqual([]);
  });

  it("returns null when the title is missing", () => {
    expect(
      mapOpenLibraryBook("0306406152", { publishers: ["Nobody"] }),
    ).toBeNull();
  });
});
