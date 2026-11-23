"use client";

import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { getLibraryAccount, libraryLogout, subscribeLibrary } from "@/lib/useGameLibrary";

// Выход: запрос удаляет серверную сессию и очищает cookie,
// после чего обновляем серверные части страницы.

const getServerAccount = () => undefined;

export default function LogoutButton({ children, userId }: { children?: React.ReactNode; userId?: string }) {
  const router = useRouter();
  const account = useSyncExternalStore(subscribeLibrary, getLibraryAccount, getServerAccount);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogout() {
    if (pending) return;
    setPending(true);
    setError(null);
    libraryLogout();

    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
      });

      if (!response.ok) {
        setError("Локальная библиотека скрыта. Не удалось завершить выход на сервере.");
        return;
      }

      router.replace("/");
      router.refresh();
    } catch {
      setError("Локальная библиотека скрыта. Повторите выход, когда появится связь.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-3">
      {userId === account && children}
      <button
        type="button"
        onClick={handleLogout}
        disabled={pending}
        className="rounded-xl border border-white/10 bg-white/5 px-5 py-2.5 text-sm text-slate-200 transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Выходим…" : "Выйти из аккаунта"}
      </button>
      {error && (
        <p role="alert" className="text-sm text-rose-300">
          {error}
        </p>
      )}
    </div>
  );
}
