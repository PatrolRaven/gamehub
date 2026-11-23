"use client";

import { LIBRARY_STATUS_LABELS, useGameLibrary } from "@/lib/useGameLibrary";

// Компактная кнопка для карточки каталога: добавить игру со статусом
// «Хочу пройти» или убрать её из библиотеки.
export default function LibraryQuickButton({ slug }: { slug: string }) {
  const { getEntry, add, remove, status } = useGameLibrary();
  const entry = getEntry(slug);
  const label = status === "loading"
    ? "Загрузка библиотеки…"
    : status === "error"
      ? "Библиотека недоступна"
      : entry
        ? `В библиотеке: ${LIBRARY_STATUS_LABELS[entry.status]}. Убрать`
        : "Добавить в библиотеку";

  return (
    <button
      type="button"
      disabled={status !== "ready"}
      onClick={() => (entry ? remove(slug) : add(slug))}
      title={label}
      aria-label={label}
      className={`grid h-11 w-11 place-items-center rounded-full text-base backdrop-blur transition-colors disabled:opacity-50 sm:h-9 sm:w-9 ${
        entry
          ? "bg-violet-500 text-white"
          : "bg-black/40 text-white hover:bg-black/60"
      }`}
    >
      {status === "loading" ? "…" : status === "error" ? "!" : entry ? "✓" : "＋"}
    </button>
  );
}
