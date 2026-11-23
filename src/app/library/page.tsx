import type { Metadata } from "next";
import Link from "next/link";
import LibrarySyncStatus from "@/components/LibrarySyncStatus";
import LibraryList from "@/components/LibraryList";

export const metadata: Metadata = {
  title: "Библиотека",
};

export default function LibraryPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="mb-2 text-3xl font-bold">Библиотека</h1>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <p className="text-slate-400">
          Гостевая коллекция хранится в этом браузере. Библиотека аккаунта синхронизируется между устройствами.
        </p>
        <Link
          href="/stats"
          className="shrink-0 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-200 transition-colors hover:bg-white/10"
        >
          📊 Статистика
        </Link>
      </div>
      <LibrarySyncStatus />
      <LibraryList />
    </div>
  );
}
