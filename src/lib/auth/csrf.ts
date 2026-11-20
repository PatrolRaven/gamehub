// Защита от CSRF для изменяющих состояние запросов (регистрация, вход, выход).
//
// Основной барьер — cookie с SameSite=Lax: браузер не отправит её
// в межсайтовом POST. Дополнительно проверяем источник запроса:
//   * Sec-Fetch-Site (если браузер его прислал) должен быть same-origin/none;
//   * Origin (если прислан) должен совпадать с origin этого приложения.
// Запросы без обоих заголовков — не из браузера (curl, серверный health-check),
// cookie к ним автоматически не прикладывается, поэтому они не опасны.

function expectedOrigins(request: Request): string[] {
  const origins = new Set<string>();

  try {
    origins.add(new URL(request.url).origin);
  } catch {
    // Некорректный URL — просто не добавляем этот вариант.
  }

  // За прокси реальная схема и хост приходят в заголовках.
  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (host) {
    let proto = request.headers.get("x-forwarded-proto");
    if (!proto) {
      try {
        proto = new URL(request.url).protocol.replace(":", "");
      } catch {
        proto = "https";
      }
    }
    origins.add(`${proto}://${host}`);
  }

  return [...origins];
}

export function isSameOriginRequest(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return false;

  const origin = request.headers.get("origin");
  if (!origin) return true;

  return expectedOrigins(request).includes(origin);
}
