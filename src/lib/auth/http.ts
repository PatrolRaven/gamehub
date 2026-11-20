import "server-only";
import { NextResponse } from "next/server";

// Общие помощники для auth-маршрутов: одинаковые заголовки ответа
// и безопасный разбор JSON-тела.

export function jsonResponse(body: unknown, status: number) {
  return NextResponse.json(body, {
    status,
    // Ответы авторизации не кэшируются нигде.
    headers: { "Cache-Control": "no-store" },
  });
}

const MAX_BODY_BYTES = 8_000;

export type Credentials = { email: unknown; password: unknown };

// Читает email и пароль из тела запроса. Ничего не логирует:
// тело содержит пароль в открытом виде и не должно попасть в логи.
export async function readCredentials(
  request: Request,
): Promise<Credentials | null> {
  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return null;
  }

  let data: unknown;
  try {
    data = await request.json();
  } catch {
    return null;
  }

  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    return null;
  }

  const record = data as Record<string, unknown>;
  return { email: record.email, password: record.password };
}

export const INVALID_REQUEST_MESSAGE = "Некорректный запрос.";
export const REJECTED_ORIGIN_MESSAGE = "Запрос отклонён.";
