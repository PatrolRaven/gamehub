import "server-only";
import { neon } from "@neondatabase/serverless";

// Доступ к PostgreSQL есть только на сервере.
// Пакет "server-only" превращает импорт этого модуля в клиентском
// компоненте в ошибку сборки — строка подключения не попадает в бандл.
//
// Драйвер Neon работает по HTTP (fetch), поэтому на Netlify не нужен
// долгоживущий пул соединений: каждый запрос — отдельный HTTPS-вызов,
// клиент создаётся один раз на процесс и переиспользуется.

type DbClient = ReturnType<typeof neon>;

let client: DbClient | null = null;

function getConnectionString(): string | null {
  const value = process.env.DATABASE_URL;
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function isDatabaseConfigured(): boolean {
  return getConnectionString() !== null;
}

export function getDb(): DbClient {
  if (client) return client;
  const connectionString = getConnectionString();
  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured");
  }
  client = neon(connectionString);
  return client;
}

export type DbCheck =
  | { ok: true }
  | { ok: false; reason: "not_configured" | "unavailable" };

// Безопасная проверка соединения: SELECT 1.
// Наружу отдаётся только факт успеха, подробности — в серверный лог.
export async function checkDatabase(): Promise<DbCheck> {
  if (!isDatabaseConfigured()) return { ok: false, reason: "not_configured" };

  try {
    const sql = getDb();
    await sql`select 1`;
    return { ok: true };
  } catch (error) {
    console.error(
      "[db] health check failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return { ok: false, reason: "unavailable" };
  }
}
