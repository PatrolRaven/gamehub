import { createHash, randomBytes } from "node:crypto";

// Сессионные токены.
//
// В браузер уходит только «сырой» токен (в HttpOnly cookie).
// В базе хранится лишь его SHA-256 — по украденному дампу БД
// нельзя воспользоваться сессией. SHA-256 без соли здесь достаточен:
// токен уже случайный и имеет 256 бит энтропии, перебирать нечего.

export const SESSION_TOKEN_BYTES = 32;
// base64url от 32 байт — 43 символа.
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export function generateSessionToken(): string {
  return randomBytes(SESSION_TOKEN_BYTES).toString("base64url");
}

export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

// Токен приходит из cookie, то есть от клиента: перед обращением к БД
// проверяем форму, чтобы не гонять заведомо мусорные значения.
export function isValidSessionToken(value: unknown): value is string {
  return typeof value === "string" && TOKEN_PATTERN.test(value);
}
