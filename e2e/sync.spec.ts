import { randomUUID } from "node:crypto";
import { addGame, baseURL, expect, game, serverEntry, signIn, test, title, userId } from "./fixtures";

for (const keepLocal of [false, true]) {
  test("два независимых клиента разрешают конфликт: " + (keepLocal ? "локальное" : "серверное"), async ({ page, browser, credentials }) => {
    await signIn(page, credentials, "register");
    const id = await userId(page);
    await addGame(page, id);
    const context = await browser.newContext({ baseURL });
    try {
      const other = await context.newPage();
      await signIn(other, credentials, "login");
      await other.goto("/library");
      const status = other.getByLabel("Статус игры " + title);
      await expect(status).toHaveValue("want");
      await context.setOffline(true);
      await status.selectOption("dropped");
      await expect(status).toHaveValue("dropped");

      await page.getByRole("button", { name: "Играю", exact: true }).click();
      await expect.poll(async () => (await serverEntry(page, id))?.status).toBe("playing");
      await context.setOffline(false);
      const conflict = other.getByText("Конфликт изменений: " + game);
      await expect(conflict).toBeVisible();
      await other.reload();
      await expect(conflict).toBeVisible();
      if (keepLocal) {
        await page.getByRole("button", { name: "Пройдено", exact: true }).click();
        await expect.poll(async () => (await serverEntry(page, id))?.status).toBe("completed");
        await other.reload();
        await expect(other.getByText(/На сервере: Пройдено/)).toBeVisible();
      }
      await other.getByRole("button", { name: keepLocal ? "Применить своё" : "Оставить серверное" }).click();
      const expected = keepLocal ? "dropped" : "playing";
      await expect(conflict).toHaveCount(0);
      await expect(status).toHaveValue(expected);
      await expect.poll(async () => (await serverEntry(page, id))?.status).toBe(expected);
    } finally {
      await context.close();
    }
  });
}

test("избранное и независимые поля синхронизируются через сервер", async ({ page, browser, credentials }) => {
  await signIn(page, credentials, "register");
  const id = await userId(page);
  await addGame(page, id);
  const context = await browser.newContext({ baseURL });
  try {
    const other = await context.newPage();
    await signIn(other, credentials, "login");
    await other.goto("/games/" + game);
    const rating = other.getByRole("combobox", {name: "Оценка", exact: true});
    await expect(rating).toBeVisible();
    await context.setOffline(true);
    await rating.selectOption("8");
    await expect(rating).toHaveValue("8");
    await page.getByRole("button", { name: "Играю", exact: true }).click();
    await expect.poll(async () => (await serverEntry(page, id))?.status).toBe("playing");
    await page.getByRole("button", { name: /Добавить в избранное/ }).first().click();
    await expect(page.getByRole("button", {name: /Убрать из избранного/}).first()).toBeVisible();
    await context.setOffline(false);
    await expect.poll(async () => (await serverEntry(page, id))?.rating).toBe(8);
    expect((await serverEntry(page, id))?.status).toBe("playing");
    await other.goto("/favorites");
    await expect(other.getByRole("link", {name: title})).toBeVisible();
    await other.getByRole("button", {name:"Убрать из избранного"}).click();
    await expect(other.getByText("В избранном пока пусто")).toBeVisible();
    await page.goto("/favorites");
    await expect(page.getByText("В избранном пока пусто")).toBeVisible();
  } finally {
    await context.close();
  }
});

test("после потери ответа клиент отправляет тот же ID, а изменение содержимого отклоняется", async ({page, credentials}) => {
  await signIn(page, credentials, "register");
  const id = await userId(page);
  const posts: {id: string}[][] = [];
  await page.route("**/api/library", async route => {
    if (route.request().method() !== "POST") return route.continue();
    posts.push(route.request().postDataJSON());
    if (posts.length === 1) {
      expect((await route.fetch()).status()).toBe(200);
      return route.abort("failed");
    }
    return route.continue();
  });
  await addGame(page, id);
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect.poll(() => posts.length, {timeout: 35_000}).toBeGreaterThanOrEqual(2);
  expect(posts[1]).toEqual(posts[0]);
  const headers = {"x-gamehub-account": id};
  const changed = [{...posts[0][0], kind:"remove", slug:game}];
  const response = await page.request.post("/api/library", {headers, data:changed});
  expect(response.status()).toBe(409);
  expect((await response.json()).error).toBe("operation_id_reused");
  expect((await serverEntry(page, id))?.status).toBe("want");
});

test("импорт гостевых записей сохраняет данные аккаунта при совпадении", async ({page, credentials}) => {
  await addGame(page);
  await page.goto("/games/cyberpunk-2077");
  await page.getByRole("button", {name: "Играю", exact: true}).click();
  await expect(page.getByRole("button", {name: "Играю", exact: true})).toHaveAttribute("aria-pressed", "true");
  await signIn(page, credentials, "register");
  const id = await userId(page);
  const slug = "cyberpunk-2077";
  const headers = {"x-gamehub-account": id};
  const acct = {id:randomUUID(), kind:"add", slug:game, entry:{slug:game, status:"completed", addedAt:1}};
  expect((await page.request.post("/api/library", {headers, data:[acct]})).status()).toBe(200);
  await page.goto("/library");
  await expect(page.getByLabel("Статус игры " + title)).toHaveValue("completed");
  await page.getByRole("button", {name: "Импортировать гостевую библиотеку"}).click();
  await expect.poll(async () => {
    const snapshot = await (await page.request.get("/api/library", {headers})).json();
    return snapshot.library;
  }).toEqual(expect.arrayContaining([
    expect.objectContaining({slug: game, status: "completed"}),
    expect.objectContaining({slug, status: "playing"}),
  ]));
});
