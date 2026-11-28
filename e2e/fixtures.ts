import { test as base, expect, type Page } from "@playwright/test";
import { createHmac, randomUUID } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { testDatabaseUrl } from "../integration/testDatabase";

export const sql = neon(testDatabaseUrl());
export const game = "the-witcher-3";
export const title = "Ведьмак 3: Дикая Охота";
export const baseURL = "http://localhost:4187";
export type Credentials = { email: string; password: string };
export function bucket(input: string) {
  return createHmac("sha256", process.env.GAMEHUB_E2E_SECRET!).update(input).digest("hex");
}
export const test = base.extend<{ credentials: Credentials }>({
  credentials: async ({ request }, runTest) => {
    const email = randomUUID() + "@example.invalid";
    const ip = bucket("ip:local");
    await sql`delete from auth_rate_events where bucket = ${ip}`;
    try {
      expect((await request.get("/api/health/db")).status()).toBe(200);
      await runTest({ email, password: randomUUID() });
    } finally {
      await sql`delete from users where email = ${email}`;
      await sql`delete from auth_rate_events where bucket in (${ip}, ${bucket("email:" + email)})`;
    }
  },
});
export { expect };

export async function signIn(page: Page, credentials: Credentials, mode: "login" | "register") {
  await page.goto("/" + mode);
  await page.getByLabel("Email", { exact: true }).fill(credentials.email);
  await page.getByLabel("Пароль", { exact: true }).fill(credentials.password);
  await page.getByRole("button", { name: mode === "login" ? "Войти" : "Создать аккаунт" }).click();
  await expect(page.getByText(credentials.email, { exact: true })).toBeVisible();
}

export async function userId(page: Page): Promise<string> {
  const response = await page.request.get("/api/auth/session");
  expect(response.status()).toBe(200);
  const { userId } = await response.json();
  expect(typeof userId).toBe("string");
  return userId;
}
export async function serverEntry(page: Page, id: string) {
  const response = await page.request.get("/api/library", { headers: { "x-gamehub-account": id } });
  expect(response.status()).toBe(200);
  const { library } = await response.json() as { library: {slug:string; status:string; rating?:number}[] };
  return library.find(({slug}) => slug === game);
}

export async function addGame(page: Page, id?: string) {
  await page.goto("/games/" + game);
  await page.getByRole("button", { name: "Хочу пройти", exact: true }).click();
  await expect(page.getByRole("button", { name: "Хочу пройти", exact: true })).toHaveAttribute("aria-pressed", "true");
  if (id) await expect.poll(async () => (await serverEntry(page, id))?.status).toBe("want");
}
