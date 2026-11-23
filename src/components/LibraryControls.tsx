"use client";

import { useState } from "react";
import {
  LIBRARY_STATUSES,
  LIBRARY_STATUS_LABELS,
  formatPlaytime,
  useGameLibrary,
} from "@/lib/useGameLibrary";

// Редактор времени. Перемонтируется через key при изменении сохранённого
// значения, поэтому локальный черновик не требует синхронизации эффектом.
function TimeEditor({ slug, minutes }: { slug: string; minutes: number }) {
  const { setMinutes } = useGameLibrary();
  const [hours, setHours] = useState(
    minutes >= 60 ? String(Math.floor(minutes / 60)) : "",
  );
  const [rest, setRest] = useState(minutes % 60 > 0 ? String(minutes % 60) : "");

  const save = () => {
    const h = Math.min(9999, Math.max(0, Math.floor(Number(hours) || 0)));
    const m = Math.min(59, Math.max(0, Math.floor(Number(rest) || 0)));
    const total = h * 60 + m;
    setMinutes(slug, total > 0 ? total : undefined);
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5 text-slate-400">
      <span>Время</span>
      <input
        inputMode="numeric"
        aria-label="Часы"
        value={hours}
        onChange={(event) => setHours(event.target.value)}
        placeholder="0"
        className="w-12 rounded-lg border border-white/10 bg-slate-950 px-2 py-1.5 text-center text-slate-200"
      />
      <span>ч</span>
      <input
        inputMode="numeric"
        aria-label="Минуты"
        value={rest}
        onChange={(event) => setRest(event.target.value)}
        placeholder="0"
        className="w-12 rounded-lg border border-white/10 bg-slate-950 px-2 py-1.5 text-center text-slate-200"
      />
      <span>м</span>
      <button
        type="button"
        onClick={save}
        className="rounded-lg bg-white/5 px-2.5 py-1.5 text-slate-200 hover:bg-white/10"
      >
        Сохранить
      </button>
      {minutes > 0 ? (
        <span className="text-xs text-slate-500">
          {formatPlaytime(minutes)}
        </span>
      ) : null}
    </div>
  );
}

// Управление библиотекой на странице игры: статус, личная оценка, время.
export default function LibraryControls({ slug }: { slug: string }) {
  const { getEntry, add, setStatus, remove, setRating, status } = useGameLibrary();
  if (status !== "ready") {
    return (
      <p role="status" className="text-sm text-slate-400">
        {status === "loading" ? "Загрузка библиотеки…" : "Библиотека недоступна."}
      </p>
    );
  }

  const entry = getEntry(slug);

  return (
    <div className="rounded-2xl border border-white/10 bg-slate-900 p-4">
      <p aria-live="polite" className="mb-2 text-sm text-slate-400">
        {entry
          ? `В библиотеке: ${LIBRARY_STATUS_LABELS[entry.status]}`
          : "Моя библиотека"}
      </p>

      <div className="flex flex-wrap gap-2">
        {LIBRARY_STATUSES.map((status) => {
          const active = entry?.status === status.id;
          return (
            <button
              key={status.id}
              type="button"
              aria-pressed={active}
              onClick={() =>
                entry ? setStatus(slug, status.id) : add(slug, status.id)
              }
              className={`rounded-xl px-3 py-2 text-sm transition-colors ${
                active
                  ? "bg-violet-600 text-white"
                  : "bg-white/5 text-slate-300 hover:bg-white/10"
              }`}
            >
              {status.label}
            </button>
          );
        })}
      </div>

      {entry ? (
        <div className="mt-4 flex flex-col gap-3 border-t border-white/10 pt-3 text-sm sm:flex-row sm:items-center sm:gap-5">
          <label className="flex items-center gap-2 text-slate-400">
            Оценка
            <select
              value={entry.rating ?? ""}
              onChange={(event) =>
                setRating(
                  slug,
                  event.target.value ? Number(event.target.value) : undefined,
                )
              }
              className="rounded-lg border border-white/10 bg-slate-950 px-2 py-1.5 text-slate-200"
            >
              <option value="">Нет</option>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((value) => (
                <option key={value} value={value}>
                  {value}/10
                </option>
              ))}
            </select>
          </label>

          <TimeEditor
            key={entry.minutes ?? 0}
            slug={slug}
            minutes={entry.minutes ?? 0}
          />
        </div>
      ) : (
        <p className="mt-3 text-xs text-slate-500">
          Оценку и время можно вести после добавления игры в библиотеку.
        </p>
      )}

      {entry && (
        <button
          type="button"
          onClick={() => remove(slug)}
          className="mt-3 text-sm text-slate-400 underline hover:text-pink-300"
        >
          Убрать из библиотеки
        </button>
      )}
    </div>
  );
}
