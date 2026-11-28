import { defineConfig } from "@playwright/test";
import { randomBytes } from "node:crypto";

import { testDatabaseUrl } from "./integration/testDatabase";

const database = testDatabaseUrl();
const baseURL = "http://localhost:4187";
// Workers inherit the per-run secret from the runner. Each run has its own rate-limit keys.
process.env.GAMEHUB_E2E_SECRET ??= randomBytes(32).toString("hex");
export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  use: { baseURL, browserName: "chromium", trace: "off" },
  webServer: {
    command: "npm run build && npm run start -- --hostname localhost --port 4187",
    url: baseURL,
    timeout: 240_000,
    reuseExistingServer: false,
    env: {
      DATABASE_URL: database,
      AUTH_RATE_LIMIT_SECRET: process.env.GAMEHUB_E2E_SECRET,
      SITE_ID: "",
    },
  },
});
