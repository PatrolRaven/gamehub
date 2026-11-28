import { finishLogin, limitAuthRequest, reserveLogin } from "@/lib/auth/rateLimit";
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

  const limited = await limitAuthRequest(request);
  if (limited) return limited;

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

  let attempt: { key: string; id: string } | undefined;
  try {
    const reservation = await reserveLogin(email);
    if (reservation.response) return reservation.response;
    attempt = reservation;
    const user = await findUserWithHashByEmail(email);
    const matches = await verifyPassword(password, user?.passwordHash ?? await getTimingEqualizerHash());
    if (!user || !matches) {
      await finishLogin(attempt.key, attempt.id, "failure");
      attempt = undefined;
      return jsonResponse({ error: LOGIN_FAILED }, 401);
    }

    await finishLogin(attempt.key, attempt.id, "success");
    attempt = undefined;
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
  } catch {
    // Remove only a pending reservation. A failed cleanup expires with the window.
    if (attempt) await finishLogin(attempt.key, attempt.id, "cancel").catch(() => {});

    console.error("[auth] login unavailable");
    return jsonResponse(
      { error: "Не удалось выполнить вход. Попробуйте позже." },
      500,
    );
  }
}
