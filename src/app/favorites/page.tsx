import type { Metadata } from "next";
import FavoritesList from "@/components/FavoritesList";

export const metadata: Metadata = {
  title: "Избранное",
};

export default function FavoritesPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="mb-2 text-3xl font-bold">Избранное</h1>
      <p className="mb-8 text-slate-400">
        Игры, которые вы отметили сердечком. Список хранится в этом браузере.
      </p>
      <FavoritesList />
    </div>
  );
}
