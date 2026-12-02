import Link from "next/link";
import GameCard from "@/components/GameCard";
import GameCover from "@/components/GameCover";
import { FEATURED_GAME_SLUG } from "@/data/site-settings";
import { GENRES, countByGenre, games, getPopularGames } from "@/data/games";

export default function Home() {
  // Рекомендуемая игра задаётся вручную в site-settings.ts.
  // Если slug не найден — безопасно берём первую игру каталога.
  const featured =
    games.find((game) => game.slug === FEATURED_GAME_SLUG) ?? games[0];

  // Популярные — без рекомендуемой, чтобы она не повторялась дважды подряд.
  const popular = getPopularGames(games.length)
    .filter((game) => game.slug !== featured.slug)
    .slice(0, 6);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(139,92,246,0.35),transparent_55%),radial-gradient(ellipse_at_bottom_right,rgba(217,70,239,0.25),transparent_55%)]" />
        <div className="relative mx-auto max-w-6xl px-4 py-14 sm:py-20">
          <div className="grid items-center gap-8 lg:grid-cols-[1.1fr_1fr]">
            <div className="min-w-0">
              <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">
                Личная библиотека игр и трекер прогресса
              </h1>
              <p className="mt-4 text-base text-slate-300 sm:text-lg">
                Отмечайте, во что играете, сохраняйте избранное и следите за
                прогрессом. Начните без регистрации — гостевая коллекция
                останется в этом браузере.
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/games"
                  className="rounded-xl bg-violet-600 px-6 py-3 text-center font-medium text-white transition-colors hover:bg-violet-500"
                >
                  Открыть каталог
                </Link>
                <Link
                  href="/library"
                  className="rounded-xl border border-white/15 px-6 py-3 text-center font-medium text-slate-200 transition-colors hover:bg-white/5"
                >
                  Моя библиотека
                </Link>
              </div>
              <p className="mt-4 text-sm text-slate-400">
                {games.length} игр в каталоге · синхронизация между устройствами для аккаунта
              </p>
            </div>
            <Link
              href={`/games/${featured.slug}`}
              aria-label={`Игра редакции: ${featured.title}`}
              className="group relative block"
            >
              <span className="absolute left-4 top-4 z-10 rounded-full border border-white/15 bg-slate-950/75 px-3 py-1 text-sm text-slate-200 backdrop-blur">
                Игра редакции
              </span>
              <GameCover
                game={featured}
                large
                className="w-full aspect-video rounded-2xl border border-white/10 transition group-hover:border-violet-400/60"
              />
            </Link>
          </div>
        </div>
      </section>

      {/* Популярное */}
      <section className="mx-auto max-w-6xl px-4 py-14">
        <div className="mb-6 flex items-end justify-between">
          <h2 className="text-2xl font-bold">Популярные игры</h2>
          <Link
            href="/games"
            className="text-sm text-violet-400 hover:text-violet-300"
          >
            Смотреть все →
          </Link>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {popular.map((game) => (
            <GameCard key={game.slug} game={game} />
          ))}
        </div>
      </section>

      {/* Жанры */}
      <section className="mx-auto max-w-6xl px-4 pb-16">
        <h2 className="mb-6 text-2xl font-bold">Жанры</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {GENRES.map((genre) => (
            <Link
              key={genre}
              href={`/games?genre=${encodeURIComponent(genre)}`}
              className="rounded-xl border border-white/10 bg-slate-900 p-4 transition-colors hover:border-violet-500/50 hover:bg-slate-800"
            >
              <p className="font-semibold">{genre}</p>
              <p className="text-sm text-slate-400">
                Игр: {countByGenre(genre)}
              </p>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
