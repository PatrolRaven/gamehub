import "server-only";
import { LOGOUT_PENDING_COOKIE } from "./logoutState";
import { cookies } from "next/headers";
import { getDb } from "@/lib/db";
import type { PublicUser } from "./users";
import {
  generateSessionToken,
  hashSessionToken,
  isValidSessionToken,
} from "./token";

// Серверные сессии в PostgreSQL.
//
// Браузер получает только «сырой» токен в HttpOnly cookie.
// В таблице sessions лежит SHA-256 от него, поэтому сессию нельзя
// восстановить из базы. Пользователь всегда определяется по проверенной
// сессии — id из браузера мы не принимаем как доказательство личности.

export const SESSION_COOKIE_NAME = "gamehub_session";
export const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60; // 30 дней

export type { PublicUser };

function cookieOptions() {
  return {
    httpOnly: true,
    // Secure обязателен в проде; локально сайт работает по http,
    // и с Secure браузер не сохранил бы cookie.
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
  };
}

type SessionUserRow = {
  id: string;
  email: string;
  created_at: Date | string;
};

export async function createSession(userId: string): Promise<void> {
  const sql = getDb();
  const token = generateSessionToken();
  const tokenHash = hashSessionToken(token);

  // Срок жизни хранится в БД, а не только в cookie: истёкшую сессию
  // нельзя продлить, подменив cookie на клиенте.
  // Время считаем в JS и передаём параметром с явным приведением типа —
  // так запрос остаётся простым для драйвера Neon.
  const expiresAt = new Date(
    Date.now() + SESSION_TTL_SECONDS * 1000,
  ).toISOString();

  await sql`
    insert into sessions (user_id, token_hash, expires_at)
    values (${userId}, ${tokenHash}, ${expiresAt}::timestamptz)
  `;

  const store = await cookies();
  store.set({ name: LOGOUT_PENDING_COOKIE, value: "", ...cookieOptions(), httpOnly: false, maxAge: 0 });
  store.set({
    name: SESSION_COOKIE_NAME,
    value: token,
    ...cookieOptions(),
    maxAge: SESSION_TTL_SECONDS,
  });
}

// Главная точка проверки личности: читает cookie, находит неистёкшую
// сессию и возвращает только безопасные поля пользователя.
export async function getCurrentUser(): Promise<PublicUser | null> {
  const store = await cookies();
  if (store.get(LOGOUT_PENDING_COOKIE)?.value === "1") return null;
  const token = store.get(SESSION_COOKIE_NAME)?.value;

  if (!isValidSessionToken(token)) return null;

  const sql = getDb();
  const rows = (await sql`
    select u.id, u.email, u.created_at
    from sessions s
    join users u on u.id = s.user_id
    where s.token_hash = ${hashSessionToken(token)}
      and s.expires_at > now()
    limit 1
  `) as SessionUserRow[];

  const row = rows[0];
  if (!row) return null;

  return {
    id: row.id,
    email: row.email,
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : new Date(row.created_at).toISOString(),
  };
}

// Выход: удаляем конкретную серверную сессию и чистим cookie.
// Cookie сбрасывается даже если строки в БД уже нет.
export async function destroyCurrentSession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;

  if (isValidSessionToken(token)) {
    const sql = getDb();
    await sql`
      delete from sessions
      where token_hash = ${hashSessionToken(token)}
    `;
  }

  store.set({ name: LOGOUT_PENDING_COOKIE, value: "", ...cookieOptions(), httpOnly: false, maxAge: 0 });
  store.set({
    name: SESSION_COOKIE_NAME,
    value: "",
    ...cookieOptions(),
    maxAge: 0,
  });
}
