import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

const moduleUrl = new URL("../integration/testDatabase.ts", import.meta.url).href;
const appUrl = "postgresql://db.example.invalid/gamehub";
const testUrl = "postgresql://db.example.invalid/gamehub_test";

function runCheck(cwd, { app, db } = {}) {
  const env = { ...process.env };
  delete env.DATABASE_URL;
  delete env.TEST_DATABASE_URL;
  if (app) env.DATABASE_URL = app;
  if (db) env.TEST_DATABASE_URL = db;
  return spawnSync(process.execPath, ["--input-type=module", "--eval",
    `import { testDatabaseUrl } from ${JSON.stringify(moduleUrl)}; console.log(testDatabaseUrl());`],
    { cwd, env, encoding: "utf8" });
}

function temporaryDirectory(t) {
  const cwd = mkdtempSync(join(tmpdir(), "gamehub-test-env-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  return cwd;
}

test("the test runner requires TEST_DATABASE_URL even when the app URL is set", t => {
  const result = runCheck(temporaryDirectory(t), { app: appUrl });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Set TEST_DATABASE_URL/);
});

test("the test runner refuses to use the app database from a local env file", t => {
  const cwd = temporaryDirectory(t);
  writeFileSync(join(cwd, ".env.local"), "DATABASE_URL=" + appUrl);
  const result = runCheck(cwd, { db: "postgresql://db-pooler.example.invalid/gamehub" });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /separate test database/);
});

test("the test runner returns only the explicit test URL", t => {
  const result = runCheck(temporaryDirectory(t), { app: appUrl, db: testUrl });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout.trim(), testUrl);
});
