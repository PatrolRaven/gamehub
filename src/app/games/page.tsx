import type { Metadata } from "next";
import { Suspense } from "react";
import Catalog from "@/components/Catalog";

export const metadata: Metadata = {
  title: "Каталог игр",
};

export default function GamesPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="mb-2 text-3xl font-bold">Каталог игр</h1>
      <p className="mb-8 text-slate-400">
        Ищите игры по названию, фильтруйте по жанру и платформе.
      </p>
      <Suspense
        fallback={<p className="text-slate-400">Загрузка каталога…</p>}
      >
        <Catalog />
      </Suspense>
    </div>
  );
}
