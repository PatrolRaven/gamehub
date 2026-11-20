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
  } catch (error) {
    // Сессия могла быть уже удалена — cookie всё равно очищена выше,
    // но если ошибка была на этом шаге, сообщаем обезличенно.
    console.error(
      "[auth] logout failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return jsonResponse(
      { error: "Не удалось выполнить выход. Попробуйте позже." },
      500,
    );
  }
}
