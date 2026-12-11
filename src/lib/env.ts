export const DEFAULT_DATABASE_URL =
  "postgres://pahinai:pahinai@localhost:5432/pahinai";

function envOrDefault(value: string | undefined, fallback: string): string {
  const trimmed = value?.trim();
  return trimmed ? trimmed : fallback;
}

function optionalEnv(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

const parsedSmtpPort = Number(process.env.SMTP_PORT);

export const env = {
  APP_URL: envOrDefault(process.env.APP_URL, "http://localhost:3000"),
  BETTER_AUTH_URL: envOrDefault(
    process.env.BETTER_AUTH_URL,
    "http://localhost:3000",
  ),
  BETTER_AUTH_SECRET: envOrDefault(
    process.env.BETTER_AUTH_SECRET,
    "pahinai-prototype-better-auth-secret-32-chars",
  ),
  DATABASE_URL: envOrDefault(process.env.DATABASE_URL, DEFAULT_DATABASE_URL),
  TZ: envOrDefault(process.env.TZ, "Asia/Manila"),
  RESEND_API_KEY: optionalEnv(process.env.RESEND_API_KEY),
  SMTP_HOST:
    process.env.SMTP_HOST !== undefined
      ? optionalEnv(process.env.SMTP_HOST)
      : "localhost",
  SMTP_PORT:
    Number.isInteger(parsedSmtpPort) && parsedSmtpPort > 0
      ? parsedSmtpPort
      : 1025,
  SMTP_SECURE: process.env.SMTP_SECURE?.trim() === "true",
  SMTP_USER: optionalEnv(process.env.SMTP_USER),
  SMTP_PASS: optionalEnv(process.env.SMTP_PASS),
  EMAIL_FROM: envOrDefault(
    process.env.EMAIL_FROM,
    "Pahinai Library <library@pahinai.test>",
  ),
  BOOTSTRAP_ADMIN_EMAIL: envOrDefault(
    process.env.BOOTSTRAP_ADMIN_EMAIL,
    "admin@pahinai.test",
  ),
  BOOTSTRAP_ADMIN_PASSWORD: envOrDefault(
    process.env.BOOTSTRAP_ADMIN_PASSWORD,
    "PahinaiAdmin!2026",
  ),
  BOOTSTRAP_ADMIN_NAME: envOrDefault(
    process.env.BOOTSTRAP_ADMIN_NAME,
    "Pahinai Admin",
  ),
};
