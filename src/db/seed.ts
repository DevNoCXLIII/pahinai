import "dotenv/config";

import { count, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { books, copies, loans, studentProfiles, user } from "@/db/schema";
import { isValidIsbn } from "@/domain/isbn";
import { auth } from "@/lib/auth";
import { addCopies, createBook } from "@/server/catalog";
import { checkoutCopy, returnLoan } from "@/server/circulation";

const DEMO_PASSWORD = "PahinaiDemo!2026";

const librarians = [
  { name: "Mara Reyes", email: "mara.reyes@pahinai.test" },
  { name: "Elias Santos", email: "elias.santos@pahinai.test" },
];

const students = [
  {
    name: "Ana Cruz",
    email: "ana.cruz@pahinai.test",
    studentNumber: "2023-1041",
    program: "BS Computer Science",
    yearLevel: 3,
    section: "A",
  },
  {
    name: "Ben Ong",
    email: "ben.ong@pahinai.test",
    studentNumber: "2022-2087",
    program: "BS Biology",
    yearLevel: 4,
    section: "B",
  },
  {
    name: "Carla Diaz",
    email: "carla.diaz@pahinai.test",
    studentNumber: "2024-0312",
    program: "BA Literature",
    yearLevel: 2,
    section: "A",
  },
  {
    name: "Diego Reyes",
    email: "diego.reyes@pahinai.test",
    studentNumber: "2021-1156",
    program: "BS Mathematics",
    yearLevel: 4,
    section: "C",
  },
  {
    name: "Eva Lim",
    email: "eva.lim@pahinai.test",
    studentNumber: "2023-2201",
    program: "BS Psychology",
    yearLevel: 3,
    section: "B",
  },
  {
    name: "Faisal Rahman",
    email: "faisal.rahman@pahinai.test",
    studentNumber: "2024-1178",
    program: "BS Architecture",
    yearLevel: 2,
    section: "A",
  },
  {
    name: "Grace Tan",
    email: "grace.tan@pahinai.test",
    studentNumber: "2022-3054",
    program: "BA Communication",
    yearLevel: 4,
    section: "B",
  },
  {
    name: "Hugo Mendoza",
    email: "hugo.mendoza@pahinai.test",
    studentNumber: "2025-0093",
    program: "BS Information Systems",
    yearLevel: 1,
    section: "A",
  },
];

const demoBooks = [
  {
    title: "The Left Hand of Darkness",
    authors: ["Ursula K. Le Guin"],
    isbn: "9780441478125",
    publisher: "Ace",
    publishedYear: 1969,
    tags: ["Science fiction", "Gender"],
    description:
      "An envoy arrives on a world where people have no fixed gender, and must learn how trust works there.",
  },
  {
    title: "The Dispossessed",
    authors: ["Ursula K. Le Guin"],
    isbn: null,
    publisher: "Harper & Row",
    publishedYear: 1974,
    tags: ["Science fiction", "Politics"],
    description:
      "A physicist moves between two worlds with opposing ideas of freedom and community.",
  },
  {
    title: "Pride and Prejudice",
    authors: ["Jane Austen"],
    isbn: "9780141439518",
    publisher: "Penguin Classics",
    publishedYear: 1813,
    tags: ["Classics", "Romance"],
    description:
      "Elizabeth Bennet and Mr Darcy misunderstand each other in a novel about manners and money.",
  },
  {
    title: "Meditations",
    authors: ["Marcus Aurelius"],
    isbn: null,
    publisher: "Penguin Classics",
    publishedYear: 2006,
    tags: ["Philosophy", "Stoicism"],
    description:
      "A Roman emperor's private notes on duty, impermanence, and self-control.",
  },
  {
    title: "Sapiens",
    authors: ["Yuval Noah Harari"],
    isbn: "9780062316097",
    publisher: "Harper",
    publishedYear: 2011,
    tags: ["History", "Anthropology"],
    description:
      "A broad history of how Homo sapiens came to organize large societies.",
  },
  {
    title: "The Design of Everyday Things",
    authors: ["Don Norman"],
    isbn: null,
    publisher: "Basic Books",
    publishedYear: 1988,
    tags: ["Design", "Psychology"],
    description:
      "Why good tools feel obvious and bad tools make us feel stupid.",
  },
  {
    title: "Things Fall Apart",
    authors: ["Chinua Achebe"],
    isbn: null,
    publisher: "Heinemann",
    publishedYear: 1958,
    tags: ["Classics", "Africa"],
    description:
      "A Igbo leader's world changes under colonial pressure and internal fracture.",
  },
  {
    title: "One Hundred Years of Solitude",
    authors: ["Gabriel García Márquez"],
    isbn: null,
    publisher: "Harper & Row",
    publishedYear: 1967,
    tags: ["Classics", "Magical realism"],
    description:
      "The Buendía family lives through cycles of love, war, and forgetting in Macondo.",
  },
  {
    title: "The Remains of the Day",
    authors: ["Kazuo Ishiguro"],
    isbn: null,
    publisher: "Faber & Faber",
    publishedYear: 1989,
    tags: ["Fiction", "Memory"],
    description:
      "An English butler looks back on service, loyalty, and what he did not say.",
  },
  {
    title: "Beloved",
    authors: ["Toni Morrison"],
    isbn: null,
    publisher: "Knopf",
    publishedYear: 1987,
    tags: ["Fiction", "History"],
    description:
      "A formerly enslaved woman is haunted by the daughter she could not keep.",
  },
  {
    title: "The Structure of Scientific Revolutions",
    authors: ["Thomas S. Kuhn"],
    isbn: null,
    publisher: "University of Chicago Press",
    publishedYear: 1962,
    tags: ["Science", "Philosophy"],
    description:
      "How paradigms change, and why scientific progress is not a straight line.",
  },
  {
    title: "Silent Spring",
    authors: ["Rachel Carson"],
    isbn: null,
    publisher: "Houghton Mifflin",
    publishedYear: 1962,
    tags: ["Science", "Environment"],
    description: "The book that made the case against careless pesticide use.",
  },
  {
    title: "The Immortal Life of Henrietta Lacks",
    authors: ["Rebecca Skloot"],
    isbn: null,
    publisher: "Crown",
    publishedYear: 2010,
    tags: ["Science", "Ethics"],
    description:
      "The story of HeLa cells and the family whose consent was never asked.",
  },
  {
    title: "Algorithms to Live By",
    authors: ["Brian Christian", "Tom Griffiths"],
    isbn: null,
    publisher: "Henry Holt",
    publishedYear: 2016,
    tags: ["Computer science", "Psychology"],
    description: "What computer science can teach us about ordinary decisions.",
  },
  {
    title: "The Pragmatic Programmer",
    authors: ["Andrew Hunt", "David Thomas"],
    isbn: "9780135957059",
    publisher: "Addison-Wesley",
    publishedYear: 1999,
    tags: ["Computer science", "Practice"],
    description:
      "A practical guide to craft, responsibility, and keeping software maintainable.",
  },
  {
    title: "Clean Code",
    authors: ["Robert C. Martin"],
    isbn: "9780132350884",
    publisher: "Prentice Hall",
    publishedYear: 2008,
    tags: ["Computer science", "Practice"],
    description: "Techniques for code that other people can read and change.",
  },
  {
    title: "The Mythical Man-Month",
    authors: ["Frederick P. Brooks Jr."],
    isbn: null,
    publisher: "Addison-Wesley",
    publishedYear: 1975,
    tags: ["Computer science", "Management"],
    description: "Why adding people to a late software project makes it later.",
  },
  {
    title: "The Art of War",
    authors: ["Sun Tzu"],
    isbn: null,
    publisher: "Oxford University Press",
    publishedYear: 2005,
    tags: ["Strategy", "Classics"],
    description:
      "A short classic on strategy, deception, and knowing the ground.",
  },
  {
    title: "The Republic",
    authors: ["Plato"],
    isbn: null,
    publisher: "Penguin Classics",
    publishedYear: 2003,
    tags: ["Philosophy", "Politics"],
    description:
      "A dialogue on justice, the city, and the soul, written as a search rather than a answer.",
  },
  {
    title: "The Wealth of Nations",
    authors: ["Adam Smith"],
    isbn: null,
    publisher: "Penguin Classics",
    publishedYear: 1776,
    tags: ["Economics", "History"],
    description:
      "The foundational study of markets, labour, and the division of work.",
  },
  {
    title: "A Brief History of Time",
    authors: ["Stephen Hawking"],
    isbn: "9780553380163",
    publisher: "Bantam",
    publishedYear: 1988,
    tags: ["Science", "Cosmology"],
    description:
      "A short guide to the big questions about time, black holes, and the universe.",
  },
  {
    title: "Cosmos",
    authors: ["Carl Sagan"],
    isbn: null,
    publisher: "Random House",
    publishedYear: 1980,
    tags: ["Science", "Cosmology"],
    description:
      "A tour of the universe and the human effort to understand it.",
  },
  {
    title: "The Sixth Extinction",
    authors: ["Elizabeth Kolbert"],
    isbn: "9781250062185",
    publisher: "Henry Holt",
    publishedYear: 2014,
    tags: ["Science", "Environment"],
    description:
      "Field reporting on the species disappearances already underway.",
  },
  {
    title: "Braiding Sweetgrass",
    authors: ["Robin Wall Kimmerer"],
    isbn: "9781571313560",
    publisher: "Milkweed Editions",
    publishedYear: 2013,
    tags: ["Nature", "Indigenous knowledge"],
    description:
      "A botanist brings Indigenous knowledge and scientific practice into conversation.",
  },
];

async function seed() {
  const librarianIds: string[] = [];

  for (const librarian of librarians) {
    const id = await ensureUser({
      name: librarian.name,
      email: librarian.email,
      role: "librarian",
    });
    librarianIds.push(id);
  }

  const studentIds: string[] = [];

  for (const student of students) {
    const id = await ensureUser({
      name: student.name,
      email: student.email,
      role: "student",
      studentNumber: student.studentNumber,
      program: student.program,
      yearLevel: student.yearLevel,
      section: student.section,
    });
    studentIds.push(id);
  }

  const seededBooks: Array<{
    id: string;
    copies: Array<{ id: string; status: string }>;
  }> = [];

  for (const [index, book] of demoBooks.entries()) {
    const isbn = book.isbn && isValidIsbn(book.isbn) ? book.isbn : null;
    const desiredCopies = 1 + (index % 3);
    const existing = await findBook(book.title, isbn);
    const bookId =
      existing?.id ??
      (
        await createBook(
          {
            title: book.title,
            authors: book.authors,
            isbn,
            publisher: book.publisher,
            publishedYear: book.publishedYear,
            tags: book.tags,
            description: book.description,
            coverUrl: isbn
              ? `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg`
              : null,
          },
          librarianIds[0],
        )
      ).id;

    const currentCopies = await db
      .select({ id: copies.id, status: copies.status })
      .from(copies)
      .where(eq(copies.bookId, bookId));

    if (currentCopies.length < desiredCopies) {
      const created = await addCopies({
        bookId,
        count: desiredCopies - currentCopies.length,
        addedBy: librarianIds[0],
      });
      currentCopies.push(
        ...created.map((copy) => ({ id: copy.id, status: copy.status })),
      );
    }

    seededBooks.push({ id: bookId, copies: currentCopies });
  }

  const existingDemoLoans = await db
    .select({ id: loans.id })
    .from(loans)
    .where(inArray(loans.studentId, studentIds))
    .limit(1);

  if (existingDemoLoans.length === 0) {
    const now = new Date();

    for (let index = 0; index < 3; index += 1) {
      await seedLoan({
        book: seededBooks[index],
        studentId: studentIds[index],
        librarianId: librarianIds[0],
      });
    }

    for (let index = 3; index < 5; index += 1) {
      const loan = await seedLoan({
        book: seededBooks[index],
        studentId: studentIds[index],
        librarianId: librarianIds[0],
      });

      if (loan) {
        const dueAt = new Date(now.getTime() - (index - 2) * 86_400_000);
        await db.update(loans).set({ dueAt }).where(eq(loans.id, loan.id));
      }
    }

    for (let index = 5; index < 7; index += 1) {
      const loan = await seedLoan({
        book: seededBooks[index],
        studentId: studentIds[index],
        librarianId: librarianIds[0],
      });

      if (loan) {
        await returnLoan({ loanId: loan.id, returnedBy: librarianIds[0] });
      }
    }
  }

  const [bookCount] = await db.select({ value: count() }).from(books);
  const [copyCount] = await db.select({ value: count() }).from(copies);

  console.log(
    `Seed complete: ${librarians.length} librarians, ${students.length} students, ${bookCount?.value ?? 0} titles, ${copyCount?.value ?? 0} copies.`,
  );
  console.log(`Demo password for all seeded accounts: ${DEMO_PASSWORD}`);
}

async function ensureUser(input: {
  name: string;
  email: string;
  role: "librarian" | "student";
  studentNumber?: string;
  program?: string;
  yearLevel?: number;
  section?: string;
}) {
  const [existing] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, input.email))
    .limit(1);

  let userId = existing?.id;

  if (!userId) {
    const result = await auth.api.signUpEmail({
      body: {
        name: input.name,
        email: input.email,
        password: DEMO_PASSWORD,
        ...(input.studentNumber
          ? {
              username: input.studentNumber.toLowerCase(),
              displayUsername: input.studentNumber,
            }
          : {}),
      },
    });
    userId = result.user.id;
  }

  await db
    .update(user)
    .set({
      role: input.role,
      emailVerified: true,
      mustChangePassword: false,
      banned: false,
      ...(input.studentNumber
        ? {
            username: input.studentNumber.toLowerCase(),
            displayUsername: input.studentNumber,
          }
        : {}),
    })
    .where(eq(user.id, userId));

  if (input.role === "student") {
    await db
      .insert(studentProfiles)
      .values({
        userId,
        program: input.program ?? "Undeclared",
        yearLevel: input.yearLevel ?? 1,
        section: input.section,
      })
      .onConflictDoUpdate({
        target: studentProfiles.userId,
        set: {
          program: input.program ?? "Undeclared",
          yearLevel: input.yearLevel ?? 1,
          section: input.section,
          updatedAt: new Date(),
        },
      });
  }

  return userId;
}

async function findBook(title: string, isbn: string | null) {
  const [byIsbn] = isbn
    ? await db
        .select({ id: books.id })
        .from(books)
        .where(eq(books.isbn, isbn))
        .limit(1)
    : [];
  const [byTitle] = await db
    .select({ id: books.id })
    .from(books)
    .where(eq(books.title, title))
    .limit(1);

  return byIsbn ?? byTitle ?? null;
}

async function seedLoan(input: {
  book:
    | { id: string; copies: Array<{ id: string; status: string }> }
    | undefined;
  studentId: string | undefined;
  librarianId: string;
}) {
  if (!input.book || !input.studentId) {
    return null;
  }

  const copy = input.book.copies.find((item) => item.status === "available");

  if (!copy) {
    return null;
  }

  return checkoutCopy({
    copyId: copy.id,
    studentId: input.studentId,
    librarianId: input.librarianId,
  });
}

seed()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Seed failed", error);
    process.exit(1);
  });
