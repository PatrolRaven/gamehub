import Link from "next/link";
import type { Game } from "@/data/games";
import GameCover from "./GameCover";
import FavoriteButton from "./FavoriteButton";
import LibraryQuickButton from "./LibraryQuickButton";
import Rating from "./Rating";

export default function GameCard({ game }: { game: Game }) {
  return (
    <article className="group relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-white/10 bg-slate-900 transition hover:-translate-y-1 hover:border-violet-500/50 hover:shadow-xl hover:shadow-violet-900/20">
      <div className="relative">
        <GameCover
          game={game}
          className="aspect-video transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute top-3 right-3 z-10">
          <FavoriteButton slug={game.slug} />
        </div>
        <div className="absolute top-3 left-3 z-10">
          <LibraryQuickButton slug={game.slug} />
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="min-w-0 break-words font-semibold leading-snug group-hover:text-violet-300">
            {/* «Растянутая» ссылка: ::after покрывает всю карточку */}
            <Link
              href={`/games/${game.slug}`}
              className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-violet-400"
            >
              {game.title}
            </Link>
          </h3>
          <Rating value={game.rating} />
        </div>
        <p className="break-words text-sm text-slate-400">
          {game.year} · {game.developer}
        </p>
        <div className="mt-auto flex flex-wrap gap-1.5 pt-2">
          {game.genres.map((genre) => (
            <span
              key={genre}
              className="rounded-md bg-white/5 px-2 py-0.5 text-xs text-slate-300"
            >
              {genre}
            </span>
          ))}
        </div>
      </div>
    </article>
  );
}
