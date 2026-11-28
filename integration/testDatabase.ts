import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";

function databaseIdentity(value: string) {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "postgresql:" && url.protocol !== "postgres:") return null;
    return url.hostname.toLowerCase().replace("-pooler.", ".") + ":" +
      (url.port || "5432") + decodeURIComponent(url.pathname);
  } catch {
    return null;
  }
}

export function testDatabaseUrl() {
  const testUrl = process.env.TEST_DATABASE_URL?.trim();
  if (!testUrl) throw new Error("Set TEST_DATABASE_URL to a dedicated migrated test database.");
  const testIdentity = databaseIdentity(testUrl);
  if (!testIdentity) throw new Error("TEST_DATABASE_URL must be a PostgreSQL URL.");
  // Read app configuration only for the equality guard. The test URL must come from the runner.
  const appUrls = [process.env.DATABASE_URL];
  for (const file of [".env.local", ".env", ".env.production.local", ".env.production", ".env.development.local", ".env.development"]) {
    if (existsSync(file)) appUrls.push(parseEnv(readFileSync(file, "utf8")).DATABASE_URL);
  }
  if (appUrls.some(url => url && testIdentity === databaseIdentity(url))) {
    throw new Error("TEST_DATABASE_URL must point to a separate test database.");
  }
  return testUrl;
}
