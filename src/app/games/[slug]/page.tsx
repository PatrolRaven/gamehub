import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import FavoriteButton from "@/components/FavoriteButton";
import GameCard from "@/components/GameCard";
import GameCover from "@/components/GameCover";
import LibraryControls from "@/components/LibraryControls";
import Rating from "@/components/Rating";
import ScreenshotGallery from "@/components/ScreenshotGallery";
import { games, getGameBySlug, getPopularGames, getSimilarGames } from "@/data/games";

export function generateStaticParams() {
  return games.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/games/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const game = getGameBySlug(slug);
  if (!game) return { title: "Игра не найдена" };

  return {
    title: game.title,
    description: game.description,
    openGraph: {
      type: "website",
      title: game.title,
      description: game.description,
      // Путь относительный: абсолютный URL для og:image требует metadataBase.
      ...(game.image
        ? { images: [{ url: game.image, alt: `Обложка игры ${game.title}` }] }
        : {}),
    },
  };
}

// Данные локальные и все страницы игр пререндерятся заранее, поэтому
// маршруту разрешено «блокировать» навигацию: так notFound() отдаёт
// настоящий HTTP 404 для неизвестных игр.
export const instant = false;

export default async function GamePage({ params }: PageProps<"/games/[slug]">) {
  const { slug } = await params;
  const game = getGameBySlug(slug);
  if (!game) notFound();

  const similar = getSimilarGames(game);
  // Если похожих нет — показываем три популярные игры, кроме текущей.
  const related =
    similar.length > 0
      ? similar
      : getPopularGames(games.length)
          .filter((g) => g.slug !== game.slug)
          .slice(0, 3);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <nav aria-label="Хлебные крошки" className="mb-6 text-sm text-slate-400">
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link href="/" className="hover:text-white">
              Главная
            </Link>
          </li>
          <li aria-hidden="true" className="text-slate-600">
            /
          </li>
          <li>
            <Link href="/games" className="hover:text-white">
              Каталог
            </Link>
          </li>
          <li aria-hidden="true" className="text-slate-600">
            /
          </li>
          <li aria-current="page" className="text-slate-300">
            {game.title}
          </li>
        </ol>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
        <GameCover
          game={game}
          large
          className="aspect-video rounded-2xl border border-white/10"
        />

        <div className="flex flex-col gap-5">
          <div>
            <div className="mb-3 flex flex-wrap gap-2">
              {game.genres.map((genre) => (
                <Link
                  key={genre}
                  href={`/games?genre=${encodeURIComponent(genre)}`}
                  className="rounded-md bg-violet-500/15 px-2.5 py-1 text-xs text-violet-300 hover:bg-violet-500/25"
                >
                  {genre}
                </Link>
              ))}
            </div>
            <h1 className="text-3xl font-extrabold sm:text-4xl">{game.title}</h1>
          </div>

          <dl className="grid grid-cols-2 gap-4 rounded-2xl border border-white/10 bg-slate-900 p-5 text-sm">
            <div>
              <dt className="text-slate-500">Рейтинг</dt>
              <dd className="mt-1">
                <Rating value={game.rating} />
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Год выхода</dt>
              <dd className="mt-1 font-medium">{game.year}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-slate-500">Разработчик</dt>
              <dd className="mt-1 font-medium">{game.developer}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-slate-500">Платформы</dt>
              <dd className="mt-2 flex flex-wrap gap-2">
                {game.platforms.map((p) => (
                  <span
                    key={p}
                    className="rounded-md border border-white/10 px-2 py-0.5"
                  >
                    {p}
                  </span>
                ))}
              </dd>
            </div>
          </dl>

          <div>
            <FavoriteButton slug={game.slug} variant="full" />
          </div>

          <LibraryControls slug={game.slug} />
        </div>
      </div>

      <section className="mt-10 max-w-3xl">
        <h2 className="mb-3 text-xl font-bold">Об игре</h2>
        <p className="leading-relaxed text-slate-300">{game.description}</p>
      </section>

      {/* Секция появляется только если в данных есть иллюстрации. */}
      {game.screenshots && game.screenshots.length > 0 && (
        <ScreenshotGallery title={game.title} screenshots={game.screenshots} />
      )}

      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-6 text-xl font-bold">
            {similar.length > 0 ? "Похожие игры" : "Популярные игры"}
          </h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((g) => (
              <GameCard key={g.slug} game={g} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
