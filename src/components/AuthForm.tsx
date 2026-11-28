"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { libraryLogin } from "@/lib/useGameLibrary";
import { PASSWORD_MIN_LENGTH } from "@/lib/auth/validation";

// Одна форма на вход и регистрацию: отличается только адресом
// запроса и текстами. Пароль хранится в состоянии компонента и
// никуда, кроме POST-тела, не попадает.

type Mode = "login" | "register";

const config = {
  login: {
    endpoint: "/api/auth/login",
    title: "Вход",
    submitLabel: "Войти",
    pendingLabel: "Входим…",
    switchText: "Ещё нет аккаунта?",
    switchLabel: "Зарегистрироваться",
    switchHref: "/register",
  },
  register: {
    endpoint: "/api/auth/register",
    title: "Регистрация",
    submitLabel: "Создать аккаунт",
    pendingLabel: "Создаём аккаунт…",
    switchText: "Уже есть аккаунт?",
    switchLabel: "Войти",
    switchHref: "/login",
  },
} as const;

export default function AuthForm({ mode }: { mode: Mode }) {
  const copy = config[mode];
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    setPending(true);
    setError(null);

    try {
      const response = await fetch(copy.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
        credentials: "same-origin",
      });

      const data: unknown = await response.json().catch(() => null);
      const message =
        typeof data === "object" && data !== null && "error" in data
          ? String((data as { error: unknown }).error)
          : null;

      if (!response.ok) {
        setError(message ?? "Не удалось выполнить запрос. Попробуйте позже.");
        setPassword("");
        return;
      }

      libraryLogin();
      // router.refresh() перерисовывает серверные части (шапку, /account),
      // чтобы они увидели новую сессию.
      router.replace("/account");
      router.refresh();
    } catch {
      setError("Нет связи с сервером. Проверьте интернет и попробуйте снова.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md rounded-2xl border border-white/10 bg-white/5 p-6 sm:p-8">
      <h2 className="text-2xl font-semibold">{copy.title}</h2>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
        <div>
          <label
            htmlFor="email"
            className="mb-1.5 block text-sm text-slate-300"
          >
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="w-full rounded-xl border border-white/10 bg-slate-950/60 px-4 py-2.5 text-slate-100 outline-none transition-colors focus:border-violet-400"
          />
        </div>

        <div>
          <label
            htmlFor="password"
            className="mb-1.5 block text-sm text-slate-300"
          >
            Пароль
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete={
              mode === "login" ? "current-password" : "new-password"
            }
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="w-full rounded-xl border border-white/10 bg-slate-950/60 px-4 py-2.5 text-slate-100 outline-none transition-colors focus:border-violet-400"
          />
          {mode === "register" && (
            <p className="mt-1.5 text-xs text-slate-500">
              Не менее {PASSWORD_MIN_LENGTH} символов.
            </p>
          )}
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-200"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-xl bg-violet-600 px-5 py-2.5 font-medium text-white transition-colors hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? copy.pendingLabel : copy.submitLabel}
        </button>
      </form>

      <p className="mt-6 text-sm text-slate-400">
        {copy.switchText}{" "}
        <Link
          href={copy.switchHref}
          className="text-violet-300 hover:text-violet-200"
        >
          {copy.switchLabel}
        </Link>
      </p>
      <div className="mt-4 border-t border-white/10 pt-4 text-sm">
        <Link href="/library" className="text-violet-300 underline hover:text-violet-200">
          Открыть гостевую библиотеку
        </Link>
        <p className="mt-1 text-slate-400">Гостевые игры и избранное сохраняются только в этом браузере.</p>
      </div>
    </div>
  );
}
