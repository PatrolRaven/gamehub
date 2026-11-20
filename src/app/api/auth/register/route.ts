import { isSameOriginRequest } from "@/lib/auth/csrf";
import {
  INVALID_REQUEST_MESSAGE,
  REJECTED_ORIGIN_MESSAGE,
  jsonResponse,
  readCredentials,
} from "@/lib/auth/http";
import { hashPassword } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";
import { createUser } from "@/lib/auth/users";
import { validateEmail, validatePassword } from "@/lib/auth/validation";

// Регистрация по email и паролю.
// Node.js runtime здесь по умолчанию (Edge в проекте не используется),
// поэтому модуль node:crypto внутри password.ts доступен — отдельный
// `export const runtime` не нужен и при cacheComponents даже запрещён.

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return jsonResponse({ error: REJECTED_ORIGIN_MESSAGE }, 403);
  }

  const credentials = await readCredentials(request);
  if (!credentials) {
    return jsonResponse({ error: INVALID_REQUEST_MESSAGE }, 400);
  }

  // Обе проверки выполняются на сервере; клиентская валидация в форме
  // лишь дублирует их для удобства и не считается защитой.
  const email = validateEmail(credentials.email);
  if (!email.ok) {
    return jsonResponse({ error: email.error }, 400);
  }

  const password = validatePassword(credentials.password);
  if (!password.ok) {
    return jsonResponse({ error: password.error }, 400);
  }

  try {
    const passwordHash = await hashPassword(password.value);
    const created = await createUser(email.value, passwordHash);

    if (!created.ok) {
      // На регистрации скрыть существование email невозможно без
      // отправки писем: пользователь всё равно попробует войти.
      // На входе (login) мы, наоборот, отвечаем обезличенно.
      return jsonResponse(
        { error: "Этот email уже зарегистрирован. Попробуйте войти." },
        409,
      );
    }

    await createSession(created.user.id);
    return jsonResponse({ user: created.user }, 201);
  } catch (error) {
    // Наружу — обезличенный текст, подробности только в серверный лог.
    console.error(
      "[auth] registration failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return jsonResponse(
      { error: "Не удалось создать аккаунт. Попробуйте позже." },
      500,
    );
  }
}
