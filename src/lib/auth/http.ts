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

export async function readJson(request: Request, maxBytes: number): Promise<unknown> {
  if (!request.body || Number(request.headers.get("content-length")) > maxBytes) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0;
  let body = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return JSON.parse(body + decoder.decode());
      bytes += value.byteLength;
      if (bytes > maxBytes) {
        void reader.cancel().catch(() => {});
        return null;
      }
      body += decoder.decode(value, { stream: true });
    }
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

export type Credentials = { email: unknown; password: unknown };

// Читает email и пароль из тела запроса. Ничего не логирует:
// тело содержит пароль в открытом виде и не должно попасть в логи.
export async function readCredentials(
  request: Request,
): Promise<Credentials | null> {
  const data = await readJson(request, 8_000);

  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    return null;
  }

  const record = data as Record<string, unknown>;
  return { email: record.email, password: record.password };
}

export const INVALID_REQUEST_MESSAGE = "Некорректный запрос.";
export const REJECTED_ORIGIN_MESSAGE = "Запрос отклонён.";
