import { cookies } from "next/headers";
import { LOGOUT_PENDING_COOKIE } from "@/lib/auth/logoutState";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import LibrarySyncStatus from "@/components/LibrarySyncStatus";
import LogoutButton from "@/components/LogoutButton";
import { getCurrentUser } from "@/lib/auth/session";
import type { PublicUser } from "@/lib/auth/users";

export const metadata: Metadata = {
  title: "Аккаунт",
};

export default function AccountPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="mb-2 text-3xl font-bold">Аккаунт</h1>
      <p className="mb-8 text-slate-400">
        Библиотека и избранное аккаунта синхронизируются между устройствами. История остаётся в этом браузере.
      </p>
      {/* Сессия читается на каждом запросе, поэтому содержимое
          стримится внутри Suspense (требование cacheComponents). */}
      <Suspense fallback={<p className="text-slate-500">Загрузка…</p>}>
        <AccountContent />
      </Suspense>
    </div>
  );
}

async function AccountContent() {
  let user: PublicUser | null;

  try {
    user = await getCurrentUser();
  } catch {
    return <p role="status">Не удалось проверить аккаунт. Обновите страницу, когда появится связь.</p>;
  }

  if (!user && (await cookies()).get(LOGOUT_PENDING_COOKIE)?.value === "1") {
    return (
      <div className="rounded-2xl border border-white/10 p-5">
        <p className="mb-4">Данные аккаунта скрыты. Завершите выход на сервере, когда появится связь.</p>
        <LogoutButton />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto w-full max-w-md rounded-2xl border border-dashed border-white/15 p-6 text-center sm:p-8">
        <p className="text-5xl">👤</p>
        <p className="mt-4 text-lg text-slate-300">Вы не вошли в аккаунт</p>
        <p className="mt-1 text-sm text-slate-500">
          Войдите или создайте аккаунт — остальные разделы сайта доступны без
          него.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/login"
            className="rounded-xl bg-violet-600 px-5 py-2.5 font-medium text-white hover:bg-violet-500"
          >
            Войти
          </Link>
          <Link
            href="/register"
            className="rounded-xl border border-white/10 bg-white/5 px-5 py-2.5 font-medium text-slate-200 hover:bg-white/10"
          >
            Зарегистрироваться
          </Link>
        </div>
      </div>
    );
  }

  const registeredAt = new Date(user.createdAt).toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-6 sm:p-8">
      <LogoutButton userId={user.id}>
        <div>
          <p className="text-sm text-slate-400">Вы вошли как</p>
          <p className="mt-1 break-all text-xl font-semibold">{user.email}</p>
          <p className="mt-1 text-sm text-slate-500">Аккаунт создан {registeredAt}</p>
        </div>
        <LibrarySyncStatus />
        <Link href="/favorites" className="block underline">Открыть избранное</Link>
      </LogoutButton>
    </div>
  );
}
