import { isSameOriginRequest } from "@/lib/auth/csrf";
import { REJECTED_ORIGIN_MESSAGE, jsonResponse } from "@/lib/auth/http";
import { destroyCurrentSession } from "@/lib/auth/session";

// Выход: удаляет серверную сессию и очищает cookie.
// Только POST — выход меняет состояние.

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return jsonResponse({ error: REJECTED_ORIGIN_MESSAGE }, 403);
  }

  try {
    await destroyCurrentSession();
    return jsonResponse({ ok: true }, 200);
  } catch {
    console.error("[auth] logout unavailable");
    return jsonResponse(
      { error: "Не удалось выполнить выход. Попробуйте позже." },
      500,
    );
  }
}
