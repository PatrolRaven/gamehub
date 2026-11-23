import type { Metadata } from "next";
import StatsPanel from "@/components/StatsPanel";

export const metadata: Metadata = {
  title: "Статистика",
};

export default function StatsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="mb-2 text-3xl font-bold">Статистика</h1>
      <p className="mb-8 text-slate-400">
        Статистика по вашей библиотеке. История изменений хранится в этом браузере.
      </p>
      <StatsPanel />
    </div>
  );
}
