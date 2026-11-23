"use client";

import { useFavorites } from "@/lib/useFavorites";

export default function FavoriteButton({
  slug,
  variant = "icon",
}: {
  slug: string;
  variant?: "icon" | "full";
}) {
  const { isFavorite, toggle, status, busy } = useFavorites();
  const active = isFavorite(slug);
  const label = active ? "Убрать из избранного" : "Добавить в избранное";

  const onClick = () => toggle(slug);

  if (variant === "full") {
    return (
      <button
        type="button"
      disabled={status !== "ready" || busy}
        aria-pressed={active}
        onClick={onClick}
        className={`inline-flex items-center gap-2 rounded-xl px-5 py-3 font-medium transition-colors disabled:opacity-50 ${
          active
            ? "bg-pink-500/20 text-pink-300 ring-1 ring-pink-500/40 hover:bg-pink-500/30"
            : "bg-violet-600 text-white hover:bg-violet-500"
        }`}
      >
        <span>{active ? "♥" : "♡"}</span>
        {label}
      </button>
    );
  }

  return (
    <button
      type="button"
        disabled={status !== "ready" || busy}
      aria-pressed={active}
      onClick={onClick}
      title={label}
      aria-label={label}
      className={`grid h-11 w-11 place-items-center sm:h-9 sm:w-9 rounded-full text-lg backdrop-blur transition-colors disabled:opacity-50 ${
        active
          ? "bg-pink-500 text-white"
          : "bg-black/40 text-white hover:bg-black/60"
      }`}
    >
      {active ? "♥" : "♡"}
    </button>
  );
}
