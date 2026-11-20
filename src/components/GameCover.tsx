"use client";

import { useState } from "react";
import Image from "next/image";
import type { Game } from "@/data/games";

// Обложка игры. Если у игры есть `image` и он загрузился — показываем его.
// Иначе остаётся градиент + первая буква названия (прежняя заглушка).
export default function GameCover({
  game,
  className = "",
  large = false,
}: {
  game: Game;
  className?: string;
  large?: boolean;
}) {
  const [from, to] = game.cover;
  // Храним src, который не загрузился, чтобы ошибка не «залипала» при смене игры.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(game.image) && failedSrc !== game.image;

  return (
    <div
      className={`relative grid place-items-center overflow-hidden ${className}`}
      style={{ background: `linear-gradient(135deg, ${from}, ${to})` }}
      aria-hidden
    >
      {showImage ? (
        <Image
          src={game.image!}
          alt=""
          fill
          sizes={
            large
              ? "(min-width: 1024px) 55vw, 100vw"
              : "(min-width: 1024px) 384px, (min-width: 640px) 50vw, 100vw"
          }
          className="object-cover"
          onError={() => setFailedSrc(game.image ?? null)}
        />
      ) : (
        <>
          <span
            className={`font-black text-white/25 select-none ${
              large ? "text-9xl" : "text-6xl"
            }`}
          >
            {game.title.charAt(0)}
          </span>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.18),transparent_60%)]" />
        </>
      )}
    </div>
  );
}
