"use client";

import { LIBRARY_STATUS_LABELS, useGameLibrary } from "@/lib/useGameLibrary";

import type { LibraryConflict, LibraryStatus } from "@/lib/libraryModel";

function describeConflict({ operation, version, value, error }: LibraryConflict) {
  const reason = error === "legacy_receipt" ? "Эта операция была обработана до обновления."
    : error === "operation_id_reused" ? "Сервер уже обработал другое изменение с этим идентификатором." : "";
  const labels = { status: "Статус", rating: "Оценка", minutes: "Время в минутах" };
  const kind = operation.kind;
  if (kind !== "status" && kind !== "rating" && kind !== "minutes") return reason;
  const local = kind === "status" ? operation.status : operation.value;
  const format = (v: string | number | null | undefined) =>
    kind === "status" && typeof v === "string" ? LIBRARY_STATUS_LABELS[v as LibraryStatus] : (v ?? "не задано");
  const details = `${labels[kind]}. На сервере: ${version === null ? "игра удалена" : format(value)}. Ваше значение: ${format(local)}.`;
  return reason ? reason + " " + details : details;
}

export default function LibrarySyncStatus() {
  const { account, canImport, importGuest, pendingCount, syncError, conflicts, resolveConflict } = useGameLibrary();

  if (!account || (!canImport && !pendingCount && !syncError && !conflicts.length)) return null;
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
      {conflicts.map(conflict => (
        <div className="space-y-2" key={conflict.id}>
          <p><strong>Конфликт изменений: {conflict.operation.slug}</strong></p>
          <p>{describeConflict(conflict)}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => resolveConflict(conflict.id, false)} className="rounded-lg bg-white/10 px-3 py-1.5">
              Оставить серверное
            </button>
            {(conflict.version !== null || conflict.localEntry) && (
              <button type="button" onClick={() => resolveConflict(conflict.id, true, conflict.version)} className="rounded-lg bg-violet-700 px-3 py-1.5">
                Применить своё
              </button>
            )}
          </div>
        </div>
      ))}
      {(pendingCount > 0 || syncError) && (
        <p role="status">
          {pendingCount > 0 && `Ожидают отправки: ${pendingCount}. `}
          {syncError}
        </p>
      )}
    </div>
  );
}
