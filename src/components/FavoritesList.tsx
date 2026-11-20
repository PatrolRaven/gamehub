"use client";

import Link from "next/link";
import GameCard from "./GameCard";
import { games } from "@/data/games";
import { useFavorites } from "@/lib/useFavorites";

export default function FavoritesList() {
  const { favorites } = useFavorites();
  const list = games.filter((g) => favorites.includes(g.slug));

  if (list.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-white/15 py-16 text-center">
        <p className="text-5xl">♡</p>
        <p className="mt-4 text-lg text-slate-300">В избранном пока пусто</p>
        <p className="mt-1 text-sm text-slate-500">
          Нажмите на сердечко на карточке игры, чтобы добавить её сюда.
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

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {list.map((game) => (
        <GameCard key={game.slug} game={game} />
      ))}
    </div>
  );
}
