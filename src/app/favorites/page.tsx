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
        Игры, которые вы отметили сердечком. Избранное аккаунта доступно на других устройствах.
      </p>
      <FavoritesList />
    </div>
  );
}
