import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { parse as parseDotenv } from "dotenv";
import { z } from "zod";

const envSchema = z.object({
  APP_URL: z.string().url().default("http://localhost:3000"),
  BETTER_AUTH_URL: z.string().url().default("http://localhost:3000"),
  BETTER_AUTH_SECRET: z.string().min(32),
  DATABASE_URL: z.string().min(1),
  TZ: z.string().default("Asia/Manila"),
  RESEND_API_KEY: z.string().optional(),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().positive().default(1025),
  SMTP_SECURE: z
    .string()
    .optional()
    .transform((value) => value === "true"),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  EMAIL_FROM: z.string().default("Pahinai Library <library@pahinai.test>"),
  BOOTSTRAP_ADMIN_EMAIL: z.string().email().optional(),
  BOOTSTRAP_ADMIN_PASSWORD: z.string().min(12).optional(),
  BOOTSTRAP_ADMIN_NAME: z.string().default("Pahinai Admin"),
});

export type Env = z.infer<typeof envSchema>;

export function decodeEnvBuffer(buffer: Buffer): string {
  if (buffer.length >= 2 && buffer[0] === 0xff && buffer[1] === 0xfe) {
    return buffer.subarray(2).toString("utf16le");
  }

  if (buffer.length >= 2 && buffer[0] === 0xfe && buffer[1] === 0xff) {
    const body = Buffer.from(buffer.subarray(2));
    const aligned =
      body.length % 2 === 1 ? body.subarray(0, body.length - 1) : body;
    return aligned.swap16().toString("utf16le");
  }

  if (
    buffer.length >= 3 &&
    buffer[0] === 0xef &&
    buffer[1] === 0xbb &&
    buffer[2] === 0xbf
  ) {
    return buffer.subarray(3).toString("utf8");
  }

  return buffer.toString("utf8").replace(/^\uFEFF/, "");
}

function normalizeEnvValue(value: string | undefined): string | undefined {
  if (value === undefined) {
    return undefined;
  }

  return value.replace(/\r+$/, "");
}

function readDotenvFallback(
  cwd: string,
  nodeEnv: string | undefined,
): Record<string, string> {
  const mode =
    nodeEnv === "test"
      ? "test"
      : nodeEnv === "production"
        ? "production"
        : "development";

  const candidates = [
    `.env.${mode}.local`,
    mode !== "test" ? ".env.local" : null,
    `.env.${mode}`,
    ".env",
  ].filter((name): name is string => name !== null);

  const loaded: Record<string, string> = {};

  for (const fileName of candidates) {
    const filePath = path.resolve(cwd, fileName);
    if (!existsSync(filePath)) {
      continue;
    }

    const parsed = parseDotenv(decodeEnvBuffer(readFileSync(filePath)));
    for (const [key, value] of Object.entries(parsed)) {
      if (loaded[key] === undefined) {
        loaded[key] = value;
      }
    }
  }

  return loaded;
}

export function parseEnv(
  source: Record<string, string | undefined> = process.env,
  cwd: string = process.cwd(),
): Env {
  const raw: Record<string, string | undefined> = {
    APP_URL: normalizeEnvValue(source.APP_URL),
    BETTER_AUTH_URL: normalizeEnvValue(source.BETTER_AUTH_URL),
    BETTER_AUTH_SECRET: normalizeEnvValue(source.BETTER_AUTH_SECRET),
    DATABASE_URL: normalizeEnvValue(source.DATABASE_URL),
    TZ: normalizeEnvValue(source.TZ),
    RESEND_API_KEY: normalizeEnvValue(source.RESEND_API_KEY),
    SMTP_HOST: normalizeEnvValue(source.SMTP_HOST),
    SMTP_PORT: normalizeEnvValue(source.SMTP_PORT),
    SMTP_SECURE: normalizeEnvValue(source.SMTP_SECURE),
    SMTP_USER: normalizeEnvValue(source.SMTP_USER),
    SMTP_PASS: normalizeEnvValue(source.SMTP_PASS),
    EMAIL_FROM: normalizeEnvValue(source.EMAIL_FROM),
    BOOTSTRAP_ADMIN_EMAIL: normalizeEnvValue(source.BOOTSTRAP_ADMIN_EMAIL),
    BOOTSTRAP_ADMIN_PASSWORD: normalizeEnvValue(
      source.BOOTSTRAP_ADMIN_PASSWORD,
    ),
    BOOTSTRAP_ADMIN_NAME: normalizeEnvValue(source.BOOTSTRAP_ADMIN_NAME),
  };

  if (raw.BETTER_AUTH_SECRET === undefined || raw.DATABASE_URL === undefined) {
    const fallback = readDotenvFallback(cwd, source.NODE_ENV);
    for (const key of Object.keys(raw)) {
      if (raw[key] === undefined && fallback[key] !== undefined) {
        raw[key] = normalizeEnvValue(fallback[key]);
      }
    }
  }

  return envSchema.parse(raw);
}
