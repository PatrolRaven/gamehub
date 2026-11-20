import { isSameOriginRequest } from "@/lib/auth/csrf";
import {
  INVALID_REQUEST_MESSAGE,
  REJECTED_ORIGIN_MESSAGE,
  jsonResponse,
  readCredentials,
} from "@/lib/auth/http";
import { getTimingEqualizerHash, verifyPassword } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";
import { findUserWithHashByEmail } from "@/lib/auth/users";
import { normalizeEmail } from "@/lib/auth/validation";

// Вход. Ответ на любую неудачу одинаковый: нельзя узнать,
// зарегистрирован ли email.

const LOGIN_FAILED = "Неверный email или пароль.";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return jsonResponse({ error: REJECTED_ORIGIN_MESSAGE }, 403);
  }

  const credentials = await readCredentials(request);
  if (!credentials) {
    return jsonResponse({ error: INVALID_REQUEST_MESSAGE }, 400);
  }

  const email =
    typeof credentials.email === "string"
      ? normalizeEmail(credentials.email)
      : "";
  const password =
    typeof credentials.password === "string" ? credentials.password : "";

  // Пустая форма — это не «неверный пароль», а незаполненные поля.
  // Существование аккаунта такой ответ не выдаёт.
  if (email.length === 0 || password.length === 0) {
    return jsonResponse({ error: "Введите email и пароль." }, 400);
  }

  try {
    const user = await findUserWithHashByEmail(email);

    if (!user) {
      // Считаем scrypt вхолостую, чтобы время ответа не выдавало
      // отсутствие аккаунта.
      await verifyPassword(password, await getTimingEqualizerHash());
      return jsonResponse({ error: LOGIN_FAILED }, 401);
    }

    const passwordMatches = await verifyPassword(password, user.passwordHash);
    if (!passwordMatches) {
      return jsonResponse({ error: LOGIN_FAILED }, 401);
    }

    await createSession(user.id);

    // Наружу уходят только безопасные поля — без хеша пароля.
    return jsonResponse(
      {
        user: {
          id: user.id,
          email: user.email,
          createdAt: user.createdAt,
        },
      },
      200,
    );
  } catch (error) {
    console.error(
      "[auth] login failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    return jsonResponse(
      { error: "Не удалось выполнить вход. Попробуйте позже." },
      500,
    );
  }
}
