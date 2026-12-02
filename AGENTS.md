# Pahinai

Pahinai is a single-location university library circulation system with a student portal. It tracks books, physical copies, loans, and the people who manage and use them.

## Stack

- Next.js App Router, React, TypeScript
- Bun for package management and scripts
- PostgreSQL 17 via Docker Compose
- Drizzle ORM and drizzle-kit migrations
- Better Auth with username, admin, and magic-link plugins
- Resend for transactional email, with a development console fallback
- Tailwind CSS with Radix primitives
- Biome for linting and formatting
- Vitest for domain tests, Playwright for critical flows

## Commands

```bash
bun install
bun run services:up    # start Postgres + Mailpit
bun run db:setup       # migrate + bootstrap the first admin
bun run db:seed        # demo librarians, students, books, and loans
bun run dev            # start Next.js
bun run check          # Biome + TypeScript
bun run test           # Vitest
bun run test:e2e       # Playwright
bun run worker:reminders  # run due-soon/overdue email batch once
bun run worker:schedule   # daily 08:00 Asia/Manila scheduler
```

## Roles

Admin, Librarian, and Student are strictly separated. Admin manages accounts only. Librarian manages the catalog and circulation. Student browses the catalog and views their own loans. Never let one role inherit another's capabilities. Read `GLOSSARY.md` and `docs/adr/0002-strict-role-separation.md` before changing permissions.

## Domain language

Use the terms in `GLOSSARY.md`. In particular: a **Book** is a title record, a **Copy** is a physical item, and a **Loan** attaches a **Copy** to a **Student**. A **Borrowing Block** is not a **Fine**; Pahinai does not use fines.

## Conventions

- Server-side authorization is mandatory. UI hiding is not authorization.
- Keep domain policy in `src/domain/` and test it with Vitest.
- Use Drizzle migrations; never edit the database schema by hand.
- Use `bun` for scripts and `bunx` for one-off CLIs.
- Run `bun run check` before committing.
- Use the Impeccable design system in `DESIGN.md` for every screen.
- Deployment, backups, and the production Compose stack live in `docs/operations/`.

## Agent skills

### Issue tracker

Issues and specs live in GitHub Issues (`DevNoCXLIII/pahinai`) via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Five canonical labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context layout (`GLOSSARY.md` and `docs/adr/` at the repo root). See `docs/agents/domain.md`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
