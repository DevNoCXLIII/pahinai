# Pahinai

Pahinai is a university library circulation system with a student portal. It is built for one library location: a catalog of books, the physical copies the library owns, loans, and the people who manage and use them.

## What is built

- **Admin** — create and manage admins, librarians, and students; resend setup links; trigger password resets; deactivate and reactivate accounts. Admin has no catalog or circulation access.
- **Librarian** — dashboard, catalog, ISBN lookup, copy management, barcode labels, checkout, returns, renewals, lost/damaged resolution, student lookup, due slips.
- **Student** — search the catalog, view current and past loans, see due dates and borrowing blocks, and change a password. No self-service renewals or holds.
- **Circulation rules** — three active loans, a five-working-day default due date, one renewal, a hard block for overdue or unresolved cases, and a recorded limit override.
- **Email** — account setup, password resets, due-soon reminders, and weekly overdue reminders through Resend. Setup links are also stored as an admin fallback.
- **Deployment** — a self-hosted Docker Compose stack with Postgres, migrations, bootstrap, the app, a reminder worker, and Caddy.

## Stack

- Next.js 16 App Router, React 19, TypeScript
- Bun for package management and scripts
- PostgreSQL 17 in Docker
- Drizzle ORM and drizzle-kit migrations
- Better Auth (email/password, username, admin, magic link)
- Resend for transactional email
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

Start the database, apply migrations, create the first admin, and optionally seed demo data:

```bash
bun run services:up
bun run db:setup
bun run db:seed
bun run dev
```

Development email goes to Mailpit at `http://localhost:8025`. `bun run services:up` starts both Postgres and Mailpit.

Open `http://localhost:3001/login`.

If you change the local port, update both `APP_URL` and `BETTER_AUTH_URL`, or the Better Auth origin check will reject sign-in.

## Demo accounts

The seed is idempotent and creates two librarians, eight students, 24 titles, 48 copies, five active loans (two overdue), and two returned loans.

| Role | Sign in with | Password |
| --- | --- | --- |
| Admin | `BOOTSTRAP_ADMIN_EMAIL` from `.env` | `BOOTSTRAP_ADMIN_PASSWORD` from `.env` |
| Librarian | `mara.reyes@pahinai.test` | `PahinaiDemo!2026` |
| Librarian | `elias.santos@pahinai.test` | `PahinaiDemo!2026` |
| Student | `2023-1041` | `PahinaiDemo!2026` |
| Student | `2025-0093` | `PahinaiDemo!2026` |

These are demo credentials. Change or remove demo accounts before using the library for real.

## Resetting local data

To wipe the local database and rebuild it from scratch with migrations, the bootstrap admin, and demo data:

```bash
bun run services:up
bun run db:reset
```

`db:reset` drops and recreates the database in `DATABASE_URL`, then runs `db:setup` and `db:seed`. It refuses to run against a non-local database host.

The Docker equivalent, which also removes the Postgres volume, is:

```bash
docker compose down -v
bun run services:up
bun run db:setup
bun run db:seed
```

## Roles

| Role | Can do | Cannot do |
| --- | --- | --- |
| Admin | Create and manage accounts, resend setup links, deactivate users | Browse the catalog or circulation records |
| Librarian | Manage books and copies, check out, return, renew, resolve lost/damaged copies | Manage user accounts |
| Student | Search the catalog, view current and past loans, change password | Manage the library or borrow without a librarian |

The separation is deliberate. See `docs/adr/0002-strict-role-separation.md`.

## Loan policy

- Three active loans per student, one renewal per loan.
- At checkout, librarians can set a due date. The default is five working days after checkout, skipping Saturdays and Sundays. The loan is due at the end of the selected date in Asia/Manila.
- Renewal extends from the current due date by 14 days and is blocked when the loan is overdue or the account is deactivated.
- Librarians can override the limit with a recorded reason, never a borrowing block.
- Overdue loans, unresolved lost/damaged copies, and deactivated accounts block new checkout.
- No fines. Lost and damaged cases close with a librarian resolution note.
- Duplicate copies of the same title may be borrowed at the same time.
- Due dates and reminders use Asia/Manila. Reminders go out at 08:00, three days before due, on the first overdue day, and weekly after that.

## Email

Development uses Mailpit: SMTP on `localhost:1025`, web inbox at `http://localhost:8025`. Setup links, password resets, and reminders all land there.

Production uses Resend. Set `RESEND_API_KEY` and `EMAIL_FROM`; leave `SMTP_HOST` blank. Without either transport, setup and reset links are printed to the terminal and recorded in `email_log` so an admin can copy the link. Reminder emails are also logged and deduplicated.

## Scripts

| Script | Purpose |
| --- | --- |
| `bun run dev` | Start Next.js |
| `bun run build` | Production build |
| `bun run check` | Biome plus TypeScript |
| `bun run test` | Vitest domain tests |
| `bun run test:e2e` | Playwright critical flows |
| `bun run services:up` | Start Postgres and Mailpit |
| `bun run services:down` | Stop the dev services |
| `bun run db:up` | Start Postgres only |
| `bun run mail:up` | Start Mailpit only |
| `bun run db:generate` | Generate a Drizzle migration |
| `bun run db:migrate` | Apply migrations |
| `bun run db:bootstrap` | Create the env bootstrap admin |
| `bun run db:setup` | Migrate and bootstrap |
| `bun run db:reset` | Drop the local DB, then migrate, bootstrap, and seed |
| `bun run db:seed` | Seed demo data |
| `bun run worker:reminders` | Run the reminder batch once |
| `bun run worker:schedule` | Run the daily reminder scheduler |

## End-to-end tests

```bash
bunx playwright install chromium
bun run db:seed
bun run test:e2e
```

The suite uses the seeded librarian, student, and admin accounts. It checks out, renews, and returns a copy, verifies the student's reading history, and confirms the admin directory renders.

## Deployment

The production stack lives in `compose.prod.yaml`, `Dockerfile`, and `Caddyfile`.

```bash
cp .env.production.example .env.production
# fill in the domain, secrets, database password, Resend key, and bootstrap admin
docker compose --env-file .env.production -f compose.prod.yaml up -d --build
```

Migrations and bootstrap run automatically. Full instructions, backup, and restore steps are in `docs/operations/deployment.md` and `docs/operations/backups.md`.

## Documentation

- `GLOSSARY.md` — domain language
- `docs/adr/` — architecture decisions
- `DESIGN.md` — visual system and anti-slop rules
- `AGENTS.md` — agent setup, issue tracker, and conventions
- `docs/agents/` — issue tracker and triage configuration
- `docs/operations/` — deployment and backups
