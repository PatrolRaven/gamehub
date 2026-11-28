import { randomUUID } from "node:crypto";
import { addGame, bucket, expect, game, signIn, sql, test, title, userId } from "./fixtures";

test("регистрация, выход с отзывом сессии, вход и серверное истечение", async ({ page, credentials }) => {
  await signIn(page, credentials, "register");
  const id = await userId(page);
  await addGame(page, id);
  await page.getByRole("button", {name: /Добавить в избранное/}).first().click();
  await expect(page.getByRole("button", {name: /Убрать из избранного/}).first()).toBeVisible();
  await page.goto("/account");
  await page.getByRole("button", { name: "Выйти из аккаунта" }).click();
  await expect(page).toHaveURL(/\/$/);
  expect(await sql`select id from sessions where user_id = ${id}`).toHaveLength(0);
  expect(await (await page.request.get("/api/auth/session")).json()).toEqual({userId: null});

  await signIn(page, credentials, "login");
  await page.goto("/favorites");
  await expect(page.getByRole("link", {name: title})).toBeVisible();
  await page.goto("/library");
  await expect(page.getByLabel("Статус игры " + title)).toBeVisible();
  await sql`update sessions set created_at = now() - interval '31 days',
    expires_at = now() - interval '1 second' where user_id = ${id}`;
  expect(await (await page.request.get("/api/auth/session")).json()).toEqual({userId: null});
  for (const path of ["/api/library", "/api/favorites"]) {
    expect((await page.request.get(path, { headers: {"x-gamehub-account": id} })).status()).toBe(401);
  }
  await page.reload();
  await expect(page.getByText("Библиотека пока пуста")).toBeVisible();
  await expect(page.getByLabel("Статус игры " + title)).toHaveCount(0);
  await page.goto("/favorites");
  await expect(page.getByText("В избранном пока пусто")).toBeVisible();
});

test("доступ к библиотеке и избранному привязан к аккаунту сессии", async ({ page, credentials, request }) => {
  await signIn(page, credentials, "register");
  const id = await userId(page);
  for (const path of ["/api/library", "/api/favorites"]) {
    const data = path.endsWith("favorites") ? { favorite: true, slugs: [game] } :
      [{id: randomUUID(), slug: game, kind: "add", entry: {slug: game, status: "want", addedAt: 1}}];
    const headers = {"x-gamehub-account": id};
    expect((await request.get(path, {headers})).status()).toBe(401);
    expect((await request.post(path, {headers, data})).status()).toBe(401);
    const mismatch = {"x-gamehub-account": randomUUID()};
    expect((await page.request.get(path, {headers: mismatch})).status()).toBe(409);
    expect((await page.request.post(path, {headers: mismatch, data})).status()).toBe(409);
    expect((await page.request.post(path, {headers: {...headers, origin: "https://example.invalid"}, data})).status()).toBe(403);
    const oversized = JSON.stringify(data).padEnd(32_001, " ");
    expect((await page.request.post(path, {headers, data: oversized})).status()).toBe(400);
    const snapshot = await page.request.get(path, {headers});
    expect(snapshot.status()).toBe(200);
    expect((await snapshot.json())[path.split("/").pop()!]).toEqual([]);
  }
});

test("лимит email учитывает параллельные ошибки, сброс при входе и срок окна", async ({ request, credentials }) => {
  expect((await request.post("/api/auth/register", {data: credentials})).status()).toBe(201);
  const wrong = {...credentials, email: credentials.email.toUpperCase(), password: randomUUID()};
  const attempt = () => request.post("/api/auth/login", {data: wrong});
  for (let i = 0; i < 4; i++) expect((await attempt()).status()).toBe(401);
  expect((await request.post("/api/auth/login", {data: credentials})).status()).toBe(200);
  const responses = await Promise.all(Array.from({length: 6}, attempt));
  expect(responses.filter(r => r.status() === 401)).toHaveLength(5);
  const denied = responses.filter(r => r.status() === 429);
  expect(denied).toHaveLength(1);
  expect(Number(denied[0].headers()["retry-after"])).toBeGreaterThan(0);
  await sql`update auth_rate_events set occurred_at = now() - interval '15 minutes'
    where bucket = ${bucket("email:" + credentials.email)}`;
  expect((await attempt()).status()).toBe(401);
});

test("вход и регистрация разделяют атомарный лимит IP", async ({request, credentials}) => {
  const oversized = JSON.stringify(credentials).padEnd(8_001, " ");
  expect((await request.post("/api/auth/register", {data: oversized})).status()).toBe(400);
  await sql`delete from auth_rate_events where bucket = ${bucket("ip:local")}`;
  const attempts = await Promise.all(Array.from({length:21}, (_, i) =>
    request.post(i % 2 ? "/api/auth/login" : "/api/auth/register", {data: {}})));
  expect(attempts.filter(r => r.status() === 400)).toHaveLength(20);
  const blocked = attempts.filter(r => r.status() === 429);
  expect(blocked).toHaveLength(1);
  expect(Number(blocked[0].headers()["retry-after"])).toBeGreaterThan(0);
  await sql`update auth_rate_events set occurred_at = now() - interval '15 minutes'
    where bucket = ${bucket("ip:local")}`;
  expect((await request.post("/api/auth/register", {data: credentials})).status()).toBe(201);
});
