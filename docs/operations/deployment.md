# Deployment

Pahinai self-hosts as one Docker Compose stack: PostgreSQL, a one-shot migration, a one-shot bootstrap, the Next.js app, a reminder worker, and Caddy for TLS.

## Prerequisites

- A Linux host with Docker Engine and the Compose plugin.
- A domain whose DNS `A`/`AAAA` record points at the host.
- Ports 80 and 443 open. Caddy obtains and renews TLS certificates automatically.
- A Resend account with a verified sending domain and an API key.

## First deploy

```bash
git clone git@github.com:DevNoCXLIII/pahinai.git
cd pahinai
cp .env.production.example .env.production
```

Fill `.env.production`:

- `DOMAIN` — the public hostname.
- `APP_URL` and `BETTER_AUTH_URL` — `https://` plus the same hostname.
- `BETTER_AUTH_SECRET` — at least 32 random characters.
- `POSTGRES_PASSWORD` — a long password; use the same value inside `DATABASE_URL`.
- `RESEND_API_KEY` and `EMAIL_FROM` — a verified Resend sender.
- `BOOTSTRAP_ADMIN_*` — the first administrator. The account is created once.

Build and start:

```bash
docker compose --env-file .env.production -f compose.prod.yaml up -d --build
```

What happens, in order:

1. PostgreSQL starts and becomes healthy.
2. `migrate` applies Drizzle migrations.
3. `bootstrap` creates the first admin if it does not exist.
4. `app` starts on port 3000, behind Caddy.
5. `worker` starts the daily reminder schedule at 08:00 Asia/Manila.
6. Caddy obtains TLS and proxies the domain to the app.

Check status and logs:

```bash
docker compose --env-file .env.production -f compose.prod.yaml ps
docker compose --env-file .env.production -f compose.prod.yaml logs -f app worker caddy
```

## Demo data

The seed is optional and idempotent. It creates two librarians, eight students, 24 titles, 48 copies, five active loans, two overdue loans, and two returned loans.

```bash
docker compose --env-file .env.production -f compose.prod.yaml run --rm worker \
  bun run db:seed
```

All seeded accounts use the password `PahinaiDemo!2026`. Change or remove demo accounts before using the library for real.

## Updating

```bash
git pull
docker compose --env-file .env.production -f compose.prod.yaml up -d --build
```

Migrations and bootstrap run again; both are idempotent.

## Backups

See `docs/operations/backups.md`.

## Operational notes

- The app image runs the Next.js standalone server under Node. The worker and migration images run Bun because they execute TypeScript directly.
- The reminder worker sends due-soon mail exactly three local days before the due date, then weekly after the loan becomes overdue. Delivery is deduplicated by loan, due date, and ISO week.
- If `RESEND_API_KEY` is missing, setup and reset links are logged and stored in `email_log`. In production, configure Resend before inviting real users.
- `BETTER_AUTH_URL` must match the browser origin or sign-in will fail its origin check.
- The bootstrap admin is created only when the email does not already exist. Changing the env password later does not change the account password; use the password reset flow.
