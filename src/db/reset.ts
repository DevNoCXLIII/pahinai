import "dotenv/config";

import postgres from "postgres";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  console.error("DATABASE_URL is required to reset the database.");
  process.exit(1);
}

const url = new URL(databaseUrl);
const databaseName = url.pathname.replace(/^\//, "");
const localHosts = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

if (!/^[a-zA-Z0-9_]+$/.test(databaseName)) {
  console.error(`Refusing to reset invalid database name: ${databaseName}`);
  process.exit(1);
}

if (!localHosts.has(url.hostname)) {
  console.error(
    `Refusing to reset non-local database host "${url.hostname}". This script only resets local development databases.`,
  );
  process.exit(1);
}

const maintenanceUrl = new URL(url.toString());
maintenanceUrl.pathname = "/postgres";

const sql = postgres(maintenanceUrl.toString(), { max: 1 });

try {
  await sql.unsafe(`DROP DATABASE IF EXISTS "${databaseName}" WITH (FORCE)`);
  await sql.unsafe(`CREATE DATABASE "${databaseName}"`);
  console.log(`Reset database "${databaseName}".`);
} finally {
  await sql.end();
}
