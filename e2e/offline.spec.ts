import { chromium, type Page } from "@playwright/test";
import { addGame, baseURL, expect, serverEntry, signIn, test, title, userId } from "./fixtures";

async function waitForOfflineShells(page: Page) {
  await expect.poll(() => page.evaluate(async () => {
    const paths = ["/library", "/favorites"];
    return (await Promise.all(paths.map(path => caches.match(path)))).every(Boolean) &&
      navigator.serviceWorker.controller !== null;
  })).toBe(true);
}

test("гостевая библиотека и избранное переживают холодный офлайн запуск на мобильном экране", async ({}, info) => {
  const dir = info.outputPath("guest-profile");
  const options = { baseURL, viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true };
  let context = await chromium.launchPersistentContext(dir, options);
  try {
    const page = context.pages()[0];
    const accountWrites: string[] = [];
    page.on("request", request => {
      if (request.method() === "POST" && ["/api/library", "/api/favorites"].includes(new URL(request.url()).pathname)) {
        accountWrites.push(request.url());
      }
    });
    await page.goto("/login");
    await page.getByRole("link", { name: "Открыть гостевую библиотеку" }).click();
    await expect(page.getByText("Библиотека пока пуста")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
    await addGame(page);
    await page.getByRole("button", { name: /Добавить в избранное/ }).first().click();
    await expect(page.getByRole("button", { name: /Убрать из избранного/ }).first()).toBeVisible();
    expect(accountWrites).toEqual([]);
    await waitForOfflineShells(page);
    await context.close();
    context = await chromium.launchPersistentContext(dir, { ...options, offline: true });
    const reopened = context.pages()[0];
    await reopened.goto("/library");
    await expect(reopened.getByLabel("Статус игры " + title)).toHaveValue("want");
    await reopened.goto("/favorites");
    await expect(reopened.getByRole("link", {name: title})).toBeVisible();
  } finally {
    await context.close();
  }
});

test("очередь аккаунта переживает закрытие браузера и отправляется после подключения", async ({ credentials, browser }, info) => {
  const dir = info.outputPath("account-profile");
  const options = {baseURL};
  let context = await chromium.launchPersistentContext(dir, options);
  const observer = await browser.newContext(options);
  try {
    const page = context.pages()[0];
    await signIn(page, credentials, "register");
    const id = await userId(page);
    await addGame(page, id);
    await page.goto("/library");
    await waitForOfflineShells(page);
    await context.setOffline(true);
    await page.getByLabel("Статус игры " + title).selectOption("playing");
    await expect(page.getByRole("status").filter({hasText: "Ожидают отправки: 1"})).toBeVisible();
    await context.close();

    const other = await observer.newPage();
    await signIn(other, credentials, "login");
    expect((await serverEntry(other, id))?.status).toBe("want");
    context = await chromium.launchPersistentContext(dir, { ...options, offline: true });
    const reopened = context.pages()[0];
    await reopened.goto("/library");
    await expect(reopened.getByLabel("Статус игры " + title)).toHaveValue("playing");
    await expect(reopened.getByRole("status").filter({hasText: "Ожидают отправки: 1"})).toBeVisible();
    await context.setOffline(false);
    await expect.poll(async () => (await serverEntry(other, id))?.status).toBe("playing");
    await expect(reopened.getByText("Ожидают отправки: 1.")).toHaveCount(0);
  } finally {
    await context.close();
    await observer.close();
  }
});
