# Pahinai

Pahinai is a university library circulation system with a student portal. It is built for one library location: a catalog of books, the physical copies the library owns, loans, and the people who manage and use them.

The project is being built in phases. The current foundation includes the database schema, authentication, role guards, the design system, and the account bootstrap.

## Stack

- Next.js 16 App Router, React 19, TypeScript
- Bun for package management and scripts
- PostgreSQL 17 in Docker
- Drizzle ORM and drizzle-kit migrations
- Better Auth (email/password, username, admin, magic link)
- Resend for transactional email, with a console fallback in development
- Tailwind CSS 4 with Radix primitives
- Biome for linting and formatting
- Vitest for domain tests, Playwright for critical browser flows

## Quick start

Prerequisites: Bun 1.4+ and Docker.

```bash
bun install
cp .env.example .env
```

Edit `.env`:

- Set `BETTER_AUTH_SECRET` to at least 32 random characters.
- Set `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD`.
- Keep `APP_URL` and `BETTER_AUTH_URL` pointed at the local port. The example uses `3001` because port `3000` is often occupied on this machine.

Start the database, apply migrations, and create the first admin:

```bash
bun run db:up
bun run db:setup
bun run dev
```

Open `http://localhost:3001/login` and sign in with the bootstrap admin email and password.

If you change the local port, update both `APP_URL` and `BETTER_AUTH_URL`, or the Better Auth origin check will reject sign-in.

## Roles

| Role | Can do | Cannot do |
| --- | --- | --- |
| Admin | Create and manage accounts, resend setup links, deactivate users | Browse the catalog or circulation records |
| Librarian | Manage books and copies, check out, return, renew, resolve lost/damaged copies | Manage user accounts |
| Student | Search the catalog, view current and past loans, change password | Manage the library or borrow without a librarian |

The separation is deliberate. See `docs/adr/0002-strict-role-separation.md`.

## Loan policy

- Three active loans per student, 14 days, one renewal.
- Librarians can override the limit with a recorded reason, never a borrowing block.
- Overdue loans, unresolved lost/damaged copies, and deactivated accounts block new checkout.
- No fines. Lost and damaged cases close with a librarian resolution note.
- Duplicate copies of the same title may be borrowed at the same time.
- Due dates and reminders use Asia/Manila. Reminders go out at 08:00, three days before due, on the first overdue day, and weekly after that.

## Email

Set `RESEND_API_KEY` and `EMAIL_FROM` to send real email. Without a key, setup and reset links are printed to the terminal and recorded in `email_log` so an admin can copy the link.

## Scripts

| Script | Purpose |
| --- | --- |
| `bun run dev` | Start Next.js |
| `bun run build` | Production build |
| `bun run check` | Biome plus TypeScript |
| `bun run test` | Vitest |
| `bun run test:e2e` | Playwright |
| `bun run db:up` | Start Postgres |
| `bun run db:generate` | Generate a Drizzle migration |
| `bun run db:migrate` | Apply migrations |
| `bun run db:bootstrap` | Create the env bootstrap admin |
| `bun run db:setup` | Migrate and bootstrap |
| `bun run db:seed` | Seed demo data (phase 6) |

## Documentation

- `GLOSSARY.md` — domain language
- `docs/adr/` — architecture decisions
- `DESIGN.md` — visual system and anti-slop rules
- `AGENTS.md` — agent setup, issue tracker, and conventions
- `docs/agents/` — issue tracker and triage configuration
