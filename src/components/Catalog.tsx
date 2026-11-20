"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import GameCard from "./GameCard";
import { GENRES, PLATFORMS, games, type Genre, type Platform } from "@/data/games";

type SortKey = "rating" | "year" | "title";

const SORT_LABELS: Record<SortKey, string> = {
  rating: "По рейтингу",
  year: "Сначала новые",
  title: "По названию",
};

export default function Catalog() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const genreParam = searchParams.get("genre");
  const initialGenre = GENRES.includes(genreParam as Genre)
    ? (genreParam as Genre)
    : null;

  const [query, setQuery] = useState("");
  const [genre, setGenreState] = useState<Genre | null>(initialGenre);
  const [platform, setPlatform] = useState<Platform | null>(null);
  const [sort, setSort] = useState<SortKey>("rating");

  const setGenre = (value: Genre | null) => {
    setGenreState(value);
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set("genre", value);
    else params.delete("genre");
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = games.filter(
      (g) =>
        (!q ||
          g.title.toLowerCase().includes(q) ||
          g.developer.toLowerCase().includes(q)) &&
        (!genre || g.genres.includes(genre)) &&
        (!platform || g.platforms.includes(platform)),
    );
    return list.sort((a, b) => {
      if (sort === "rating") return b.rating - a.rating;
      if (sort === "year") return b.year - a.year;
      return a.title.localeCompare(b.title, "ru");
    });
  }, [query, genre, platform, sort]);

  const hasFilters = query || genre || platform;

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Поиск по названию или разработчику…"
          className="flex-1 rounded-xl border border-white/10 bg-slate-900 px-4 py-3 outline-none placeholder:text-slate-500 focus:border-violet-500"
        />
        <select
          value={platform ?? ""}
          onChange={(e) => setPlatform((e.target.value || null) as Platform | null)}
          className="rounded-xl border border-white/10 bg-slate-900 px-4 py-3 outline-none focus:border-violet-500"
          aria-label="Платформа"
        >
          <option value="">Все платформы</option>
          {PLATFORMS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as SortKey)}
          className="rounded-xl border border-white/10 bg-slate-900 px-4 py-3 outline-none focus:border-violet-500"
          aria-label="Сортировка"
        >
          {(Object.keys(SORT_LABELS) as SortKey[]).map((key) => (
            <option key={key} value={key}>
              {SORT_LABELS[key]}
            </option>
          ))}
        </select>
      </div>

      <div className="mb-8 flex flex-wrap gap-2">
        <GenreChip active={!genre} onClick={() => setGenre(null)}>
          Все жанры
        </GenreChip>
        {GENRES.map((g) => (
          <GenreChip
            key={g}
            active={genre === g}
            onClick={() => setGenre(genre === g ? null : g)}
          >
            {g}
          </GenreChip>
        ))}
      </div>

      <div className="mb-4 flex items-center justify-between text-sm text-slate-400">
        <span>Найдено игр: {filtered.length}</span>
        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setPlatform(null);
              setGenre(null);
            }}
            className="text-violet-400 hover:text-violet-300"
          >
            Сбросить фильтры
          </button>
        )}
      </div>

      {filtered.length > 0 ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((game) => (
            <GameCard key={game.slug} game={game} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-white/15 py-16 text-center text-slate-400">
          <p className="text-lg">Ничего не найдено 😔</p>
          <p className="mt-1 text-sm">Попробуйте изменить запрос или фильтры.</p>
        </div>
      )}
    </div>
  );
}

function GenreChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-4 py-1.5 text-sm transition-colors ${
        active
          ? "bg-violet-600 text-white"
          : "bg-white/5 text-slate-300 hover:bg-white/10"
      }`}
    >
      {children}
    </button>
  );
}
