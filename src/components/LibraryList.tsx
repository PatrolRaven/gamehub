"use client";

import Link from "next/link";
import { useState } from "react";
import GameCard from "./GameCard";
import { games } from "@/data/games";
import {
  LIBRARY_STATUSES,
  formatPlaytime,
  useGameLibrary,
  type LibraryStatus,
} from "@/lib/useGameLibrary";

type Filter = LibraryStatus | "all";

export default function LibraryList() {
  const { library, setStatus, remove, status } = useGameLibrary();
  const [filter, setFilter] = useState<Filter>("all");

  if (status !== "ready") {
    return (
      <p role="status" className="text-sm text-slate-400">
        {status === "loading" ? "Загрузка библиотеки…" : "Библиотека недоступна."}
      </p>
    );
  }

  const bySlug = new Map(library.map((entry) => [entry.slug, entry]));
  // Порядок как в каталоге; игры, которых больше нет в данных, не показываем.
  const items = games.flatMap((game) => {
    const entry = bySlug.get(game.slug);
    return entry ? [{ game, entry }] : [];
  });

  const counts: Record<Filter, number> = {
    all: items.length,
    want: 0,
    playing: 0,
    completed: 0,
    dropped: 0,
  };
  for (const { entry } of items) counts[entry.status] += 1;

  const visible =
    filter === "all" ? items : items.filter(({ entry }) => entry.status === filter);

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-white/15 py-16 text-center">
        <p className="text-5xl">📚</p>
        <p className="mt-4 text-lg text-slate-300">Библиотека пока пуста</p>
        <p className="mt-1 text-sm text-slate-500">
          Добавьте игру с её страницы или кнопкой «＋» на карточке каталога.
        </p>
        <Link
          href="/games"
          className="mt-6 inline-block rounded-xl bg-violet-600 px-5 py-2.5 font-medium text-white hover:bg-violet-500"
        >
          Перейти в каталог
        </Link>
      </div>
    );
  }

  const filters: { id: Filter; label: string }[] = [
    { id: "all", label: "Все" },
    ...LIBRARY_STATUSES.map((status) => ({
      id: status.id as Filter,
      label: status.label,
    })),
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap gap-2">
        {filters.map((item) => {
          const active = filter === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(item.id)}
              className={`rounded-xl border px-3 py-1.5 text-sm transition-colors ${
                active
                  ? "border-violet-500/50 bg-violet-500/20 text-violet-200"
                  : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
              }`}
            >
              {item.label}
              <span className="ml-1.5 text-xs text-slate-400">
                {counts[item.id]}
              </span>
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-white/15 py-12 text-center text-slate-400">
          В этом статусе игр нет
        </p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map(({ game, entry }) => (
            <div key={game.slug} className="flex min-w-0 flex-col gap-2">
              <GameCard game={game} />
              {(entry.rating || entry.minutes) && (
                <p className="flex flex-wrap gap-x-3 px-1 text-xs text-slate-400">
                  {entry.rating ? (
                    <span className="rounded-md bg-violet-500/15 px-2 py-0.5 text-violet-200">
                      ★ {entry.rating}/10
                    </span>
                  ) : null}
                  {entry.minutes ? (
                    <span>{formatPlaytime(entry.minutes)}</span>
                  ) : null}
                </p>
              )}
              <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-slate-900 px-3 py-2">
                <select
                  value={entry.status}
                  onChange={(event) =>
                    setStatus(game.slug, event.target.value as LibraryStatus)
                  }
                  aria-label={`Статус игры ${game.title}`}
                  className="rounded-lg border border-white/10 bg-slate-950 px-2 py-1.5 text-sm text-slate-200"
                >
                  {LIBRARY_STATUSES.map((status) => (
                    <option key={status.id} value={status.id}>
                      {status.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => remove(game.slug)}
                  className="rounded-lg px-2 py-1.5 text-sm text-slate-400 transition-colors hover:text-pink-300"
                >
                  Убрать
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
