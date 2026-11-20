// Чистые функции валидации: без БД, без Node-специфичных API.
// Их можно импортировать и на сервере (проверка в route handler),
// и в клиентских формах — секретов здесь нет.

export const EMAIL_MAX_LENGTH = 254;
export const PASSWORD_MIN_LENGTH = 10;
// Верхняя граница защищает от исчерпания CPU: scrypt считается от
// произвольного по длине ввода, поэтому длину ограничиваем заранее.
export const PASSWORD_MAX_LENGTH = 256;

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

// Единая нормализация email для всего приложения:
// регистрация, вход и поиск в БД используют одну и ту же форму.
export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function validateEmail(raw: unknown): ValidationResult<string> {
  if (typeof raw !== "string") {
    return { ok: false, error: "Укажите email." };
  }

  const email = normalizeEmail(raw);

  if (email.length === 0) {
    return { ok: false, error: "Укажите email." };
  }
  if (email.length > EMAIL_MAX_LENGTH) {
    return { ok: false, error: "Email слишком длинный." };
  }
  // Простая проверка формы: ровно один «@», непустые части,
  // точка в домене. Полную валидацию делает доставка письма,
  // которой в этом этапе нет.
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "Введите корректный email." };
  }

  return { ok: true, value: email };
}

export function validatePassword(raw: unknown): ValidationResult<string> {
  if (typeof raw !== "string") {
    return { ok: false, error: "Укажите пароль." };
  }
  if (raw.length < PASSWORD_MIN_LENGTH) {
    return {
      ok: false,
      error: `Пароль должен содержать не менее ${PASSWORD_MIN_LENGTH} символов.`,
    };
  }
  if (raw.length > PASSWORD_MAX_LENGTH) {
    return {
      ok: false,
      error: `Пароль должен содержать не более ${PASSWORD_MAX_LENGTH} символов.`,
    };
  }
  return { ok: true, value: raw };
}
