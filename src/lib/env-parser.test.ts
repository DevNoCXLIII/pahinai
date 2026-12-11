import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { decodeEnvBuffer, parseEnv } from "./env-parser";

const tempDirs: string[] = [];

function createTempDir() {
  const dir = mkdtempSync(path.join(os.tmpdir(), "pahinai-env-"));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe("decodeEnvBuffer", () => {
  it("decodes UTF-16LE with BOM (Windows PowerShell redirection)", () => {
    const text = "BETTER_AUTH_SECRET=12345678901234567890123456789012\r\n";
    const buf = Buffer.concat([
      Buffer.from([0xff, 0xfe]),
      Buffer.from(text, "utf16le"),
    ]);
    expect(decodeEnvBuffer(buf)).toBe(text);
  });

  it("decodes UTF-8 with BOM", () => {
    const text = "DATABASE_URL=postgres://localhost:5432/pahinai\n";
    const buf = Buffer.concat([
      Buffer.from([0xef, 0xbb, 0xbf]),
      Buffer.from(text, "utf8"),
    ]);
    expect(decodeEnvBuffer(buf)).toBe(text);
  });
});

describe("parseEnv", () => {
  it("reads required variables from a UTF-16LE .env file when missing from process.env", () => {
    const dir = createTempDir();
    const content = [
      "APP_URL=http://localhost:3001",
      "BETTER_AUTH_URL=http://localhost:3001",
      "BETTER_AUTH_SECRET=12345678901234567890123456789012",
      "DATABASE_URL=postgres://pahinai:pahinai@localhost:5432/pahinai",
    ].join("\r\n");

    writeFileSync(
      path.join(dir, ".env"),
      Buffer.concat([
        Buffer.from([0xff, 0xfe]),
        Buffer.from(content, "utf16le"),
      ]),
    );

    const parsed = parseEnv({}, dir);
    expect(parsed.BETTER_AUTH_SECRET).toBe("12345678901234567890123456789012");
    expect(parsed.DATABASE_URL).toBe(
      "postgres://pahinai:pahinai@localhost:5432/pahinai",
    );
    expect(parsed.APP_URL).toBe("http://localhost:3001");
  });

  it("strips trailing carriage returns from Windows CRLF values", () => {
    const parsed = parseEnv(
      {
        APP_URL: "http://localhost:3001\r",
        BETTER_AUTH_URL: "http://localhost:3001\r",
        BETTER_AUTH_SECRET: "12345678901234567890123456789012\r",
        DATABASE_URL: "postgres://pahinai:pahinai@localhost:5432/pahinai\r",
      },
      createTempDir(),
    );

    expect(parsed.APP_URL).toBe("http://localhost:3001");
    expect(parsed.BETTER_AUTH_SECRET).toBe("12345678901234567890123456789012");
    expect(parsed.DATABASE_URL).toBe(
      "postgres://pahinai:pahinai@localhost:5432/pahinai",
    );
  });

  it("prefers existing process.env values and .env.local over .env", () => {
    const dir = createTempDir();
    writeFileSync(
      path.join(dir, ".env"),
      [
        "BETTER_AUTH_SECRET=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        "DATABASE_URL=postgres://from-env/db",
        "APP_URL=http://localhost:3001",
      ].join("\n"),
    );
    writeFileSync(
      path.join(dir, ".env.local"),
      "DATABASE_URL=postgres://from-env-local/db\n",
    );

    const parsed = parseEnv(
      {
        NODE_ENV: "development",
        APP_URL: "http://localhost:4000",
      },
      dir,
    );

    expect(parsed.APP_URL).toBe("http://localhost:4000");
    expect(parsed.DATABASE_URL).toBe("postgres://from-env-local/db");
    expect(parsed.BETTER_AUTH_SECRET).toBe("aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa");
  });
});
