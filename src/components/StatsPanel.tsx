"use client";

import Link from "next/link";
import { games } from "@/data/games";
import {
  HISTORY_LABELS,
  LIBRARY_STATUS_LABELS,
  formatPlaytime,
  useGameLibrary,
} from "@/lib/useGameLibrary";

function formatDate(at: number): string {
  if (!at) return "";
  try {
    return new Date(at).toLocaleString("ru-RU", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export default function StatsPanel() {
  const { library, history, status } = useGameLibrary();

  if (status !== "ready") {
    return (
      <p role="status" className="text-sm text-slate-400">
        {status === "loading" ? "Загрузка библиотеки…" : "Библиотека недоступна."}
      </p>
    );
  }

  const counts = { want: 0, playing: 0, completed: 0, dropped: 0 };
  let totalMinutes = 0;
  let ratingSum = 0;
  let ratedCount = 0;

  for (const entry of library) {
    counts[entry.status] += 1;
    totalMinutes += entry.minutes ?? 0;
    if (typeof entry.rating === "number") {
      ratingSum += entry.rating;
      ratedCount += 1;
    }
  }

  const average = ratedCount > 0 ? ratingSum / ratedCount : null;
  const titles = new Map(games.map((game) => [game.slug, game.title]));
  const events = history.filter((event) => titles.has(event.slug)).slice(0, 10);

  const cards: { label: string; value: string }[] = [
    { label: "Всего в библиотеке", value: String(library.length) },
    { label: "Хочу пройти", value: String(counts.want) },
    { label: "Играю", value: String(counts.playing) },
    { label: "Пройдено", value: String(counts.completed) },
    { label: "Заброшено", value: String(counts.dropped) },
    {
      label: "Общее время",
      value: totalMinutes > 0 ? formatPlaytime(totalMinutes) : "—",
    },
    {
      label: "Средняя оценка",
      // Number(...) убирает лишний «.0» у целых значений, дробь сохраняет.
      value: average !== null ? `${Number(average.toFixed(1))} / 10` : "—",
    },
  ];

  return (
    <div className="flex flex-col gap-8">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-white/10 bg-slate-900 p-4"
          >
            <p className="text-xs text-slate-500">{card.label}</p>
            <p className="mt-1 text-xl font-bold break-words">{card.value}</p>
          </div>
        ))}
      </div>

      <section>
        <h2 className="mb-3 text-xl font-bold">Последние изменения</h2>
        {events.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/15 py-10 text-center text-slate-400">
            <p>История пока пуста.</p>
            <p className="mt-1 text-sm text-slate-500">
              Добавьте игру в библиотеку — события появятся здесь.
            </p>
            <Link
              href="/games"
              className="mt-4 inline-block rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-violet-500"
            >
              Перейти в каталог
            </Link>
          </div>
        ) : (
          <ul className="flex flex-col gap-2">
            {events.map((event, index) => (
              <li
                key={`${event.slug}-${event.at}-${index}`}
                className="flex flex-wrap items-baseline justify-between gap-2 rounded-xl border border-white/10 bg-slate-900 px-4 py-3 text-sm"
              >
                <span className="min-w-0 break-words">
                  <Link
                    href={`/games/${event.slug}`}
                    className="font-medium hover:text-violet-300"
                  >
                    {titles.get(event.slug)}
                  </Link>
                  <span className="text-slate-400">
                    {" — "}
                    {HISTORY_LABELS[event.type]}
                    {event.status
                      ? `: ${LIBRARY_STATUS_LABELS[event.status]}`
                      : ""}
                  </span>
                </span>
                <span className="text-xs text-slate-500">
                  {formatDate(event.at)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
