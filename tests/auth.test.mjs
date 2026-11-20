// Модульные тесты для чистых частей авторизации.
// Запуск: npm test  (node --test, без внешних зависимостей)
// База данных здесь не используется — это тесты логики, а не интеграционные.

import assert from "node:assert/strict";
import test from "node:test";

import {
  getTimingEqualizerHash,
  hashPassword,
  verifyPassword,
} from "../src/lib/auth/password.ts";
import {
  generateSessionToken,
  hashSessionToken,
  isValidSessionToken,
} from "../src/lib/auth/token.ts";
import {
  PASSWORD_MIN_LENGTH,
  normalizeEmail,
  validateEmail,
  validatePassword,
} from "../src/lib/auth/validation.ts";
import { isSameOriginRequest } from "../src/lib/auth/csrf.ts";

// --- пароли -------------------------------------------------------------

test("хеш пароля не содержит исходный пароль и имеет версию схемы", async () => {
  const password = "super-secret-password";
  const stored = await hashPassword(password);

  assert.ok(stored.startsWith("scrypt$1$"), `неожиданный формат: ${stored}`);
  assert.ok(!stored.includes(password));
  assert.equal(stored.split("$").length, 7);
});

test("верный пароль проходит проверку", async () => {
  const stored = await hashPassword("correct horse battery staple");
  assert.equal(await verifyPassword("correct horse battery staple", stored), true);
});

test("неверный пароль не проходит проверку", async () => {
  const stored = await hashPassword("correct horse battery staple");
  assert.equal(await verifyPassword("Correct horse battery staple", stored), false);
  assert.equal(await verifyPassword("", stored), false);
});

test("два хеша одного пароля различаются (уникальная соль)", async () => {
  const first = await hashPassword("same-password-twice");
  const second = await hashPassword("same-password-twice");

  assert.notEqual(first, second);
  assert.equal(await verifyPassword("same-password-twice", first), true);
  assert.equal(await verifyPassword("same-password-twice", second), true);
});

test("битые и поддельные хеши отклоняются без исключений", async () => {
  const bad = [
    "",
    "not-a-hash",
    "scrypt$1$abc",
    "scrypt$2$32768$8$1$c2FsdHNhbHRzYWx0$aGFzaGhhc2hoYXNoaGFzaA",
    "scrypt$1$32768$8$1$!!!$!!!",
    // Слишком дорогие параметры — отказ, а не зависание.
    "scrypt$1$99999999$8$1$c2FsdHNhbHRzYWx0$aGFzaGhhc2hoYXNoaGFzaA",
  ];

  for (const stored of bad) {
    assert.equal(await verifyPassword("whatever", stored), false, stored);
  }
});

test("заглушка для выравнивания времени сама по себе не является паролем", async () => {
  const hash = await getTimingEqualizerHash();
  assert.equal(await verifyPassword("", hash), false);
  assert.equal(await verifyPassword("password", hash), false);
});

// --- токены сессии ------------------------------------------------------

test("токен сессии случайный и нужной длины", () => {
  const first = generateSessionToken();
  const second = generateSessionToken();

  assert.equal(first.length, 43);
  assert.notEqual(first, second);
  assert.equal(isValidSessionToken(first), true);
});

test("хранится только SHA-256 токена", () => {
  const token = generateSessionToken();
  const hash = hashSessionToken(token);

  assert.match(hash, /^[0-9a-f]{64}$/);
  assert.ok(!hash.includes(token));
  assert.equal(hashSessionToken(token), hash);
  assert.notEqual(hashSessionToken(generateSessionToken()), hash);
});

test("мусор вместо токена не проходит проверку формы", () => {
  for (const value of ["", "abc", "a".repeat(42), "a".repeat(44), null, undefined, 123]) {
    assert.equal(isValidSessionToken(value), false, String(value));
  }
});

// --- валидация входных данных ------------------------------------------

test("email нормализуется: trim и нижний регистр", () => {
  assert.equal(normalizeEmail("  Player@GameHub.RU \n"), "player@gamehub.ru");
  assert.equal(normalizeEmail("UPPER@EXAMPLE.COM"), "upper@example.com");
});

test("корректные email проходят валидацию уже нормализованными", () => {
  const result = validateEmail("  Player@GameHub.RU ");

  assert.equal(result.ok, true);
  assert.equal(result.value, "player@gamehub.ru");
});

test("некорректные email отклоняются", () => {
  const bad = [
    "",
    "   ",
    "no-at-sign.example.com",
    "@example.com",
    "user@",
    "user@example",
    "user@.com",
    "user@@example.com",
    "user name@example.com",
    `${"a".repeat(250)}@example.com`,
    null,
    undefined,
    42,
  ];

  for (const value of bad) {
    assert.equal(validateEmail(value).ok, false, String(value));
  }
});

test("пароль короче минимума отклоняется", () => {
  const tooShort = "a".repeat(PASSWORD_MIN_LENGTH - 1);
  assert.equal(validatePassword(tooShort).ok, false);
  assert.equal(
    validatePassword("a".repeat(PASSWORD_MIN_LENGTH)).ok,
    true,
  );
});

test("слишком длинный пароль и не-строка отклоняются", () => {
  assert.equal(validatePassword("a".repeat(1000)).ok, false);
  assert.equal(validatePassword(null).ok, false);
  assert.equal(validatePassword(12345678901).ok, false);
});

test("пробелы считаются частью пароля, а не обрезаются", () => {
  const withSpaces = "   spaces inside   ";
  assert.equal(validatePassword(withSpaces).ok, true);
  assert.equal(validatePassword(withSpaces).value, withSpaces);
});

// --- CSRF ---------------------------------------------------------------

function makeRequest(url, headers = {}) {
  return new Request(url, { method: "POST", headers });
}

test("запросы без заголовков источника (не из браузера) не блокируются", () => {
  assert.equal(
    isSameOriginRequest(makeRequest("https://gamehub.example/api/auth/login")),
    true,
  );
});

test("совпадающий Origin пропускается, чужой — блокируется", () => {
  assert.equal(
    isSameOriginRequest(
      makeRequest("https://gamehub.example/api/auth/login", {
        origin: "https://gamehub.example",
      }),
    ),
    true,
  );

  assert.equal(
    isSameOriginRequest(
      makeRequest("https://gamehub.example/api/auth/login", {
        origin: "https://evil.example",
      }),
    ),
    false,
  );
});

test("Sec-Fetch-Site: cross-site блокируется даже без Origin", () => {
  assert.equal(
    isSameOriginRequest(
      makeRequest("https://gamehub.example/api/auth/logout", {
        "sec-fetch-site": "cross-site",
      }),
    ),
    false,
  );

  assert.equal(
    isSameOriginRequest(
      makeRequest("https://gamehub.example/api/auth/logout", {
        "sec-fetch-site": "same-origin",
      }),
    ),
    true,
  );
});

test("Origin сравнивается с x-forwarded-host за прокси", () => {
  assert.equal(
    isSameOriginRequest(
      makeRequest("http://internal-host/api/auth/login", {
        origin: "https://gamehub.example",
        "x-forwarded-host": "gamehub.example",
        "x-forwarded-proto": "https",
      }),
    ),
    true,
  );
});
