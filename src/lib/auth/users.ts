import "server-only";
import { getDb } from "@/lib/db";

// Доступ к таблице users. Только серверный код: параметризованные
// запросы и узкий набор возвращаемых полей. Хеш пароля наружу
// не отдаётся — за его проверку отвечает отдельная функция.

export type PublicUser = {
  id: string;
  email: string;
  createdAt: string;
};

type UserRow = {
  id: string;
  email: string;
  created_at: Date | string;
};

type UserWithHashRow = UserRow & {
  password_hash: string;
};

function toPublicUser(row: UserRow): PublicUser {
  return {
    id: row.id,
    email: row.email,
    // timestamptz приходит как Date; приводим к ISO-строке,
    // чтобы наружу уходил предсказуемый формат.
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : new Date(row.created_at).toISOString(),
  };
}

// Код 23505 — нарушение уникальности в PostgreSQL.
export function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "23505"
  );
}

export type CreateUserResult =
  | { ok: true; user: PublicUser }
  | { ok: false; reason: "email_taken" };

export async function createUser(
  email: string,
  passwordHash: string,
): Promise<CreateUserResult> {
  const sql = getDb();
  try {
    const rows = (await sql`
      insert into users (email, password_hash)
      values (${email}, ${passwordHash})
      returning id, email, created_at
    `) as UserRow[];

    const row = rows[0];
    if (!row) throw new Error("insert returned no rows");
    return { ok: true, user: toPublicUser(row) };
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { ok: false, reason: "email_taken" };
    }
    throw error;
  }
}

// Используется при входе: нужен и хеш (для проверки), и публичные поля.
export async function findUserWithHashByEmail(
  email: string,
): Promise<(PublicUser & { passwordHash: string }) | null> {
  const sql = getDb();
  const rows = (await sql`
    select id, email, password_hash, created_at
    from users
    where email = ${email}
    limit 1
  `) as UserWithHashRow[];

  const row = rows[0];
  if (!row) return null;
  return { ...toPublicUser(row), passwordHash: row.password_hash };
}
