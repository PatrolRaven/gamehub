"use client";

import { useGameLibrary } from "@/lib/useGameLibrary";

export default function LibrarySyncStatus() {
  const { account, canImport, importGuest, pendingCount, syncError } = useGameLibrary();

  if (!account || (!canImport && !pendingCount && !syncError)) return null;
  return (
    <div className="mb-5 space-y-2 rounded-xl border border-white/10 p-4 text-sm text-slate-300">
      {canImport && (
        <div>
          <p>Можно скопировать игры из гостевой библиотеки. Записи аккаунта сохранятся.</p>
          <button type="button" onClick={importGuest} className="mt-2 rounded-lg bg-white/10 px-3 py-1.5">
            Импортировать гостевую библиотеку
          </button>
        </div>
      )}
      {(pendingCount > 0 || syncError) && (
        <p role="status">
          {pendingCount > 0 && `Ожидают отправки: ${pendingCount}. `}
          {syncError}
        </p>
      )}
    </div>
  );
}
