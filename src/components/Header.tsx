"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useFavorites } from "@/lib/useFavorites";
import { useGameLibrary } from "@/lib/useGameLibrary";

const links: {
  href: string;
  label: string;
  hideOnMobile: boolean;
  short?: string;
}[] = [
  // На узких экранах «Главная» скрыта: на главную ведёт логотип.
  { href: "/", label: "Главная", hideOnMobile: true },
  { href: "/games", label: "Каталог", hideOnMobile: false },
  { href: "/favorites", label: "Избранное", hideOnMobile: false },
  // На мобильных «Библиотека» занимает слишком много места — оставляем иконку.
  { href: "/library", label: "Библиотека", hideOnMobile: false, short: "📚" },
  { href: "/stats", label: "Статистика", hideOnMobile: true, short: "📊" },
  { href: "/account", label: "Аккаунт", hideOnMobile: false, short: "👤" },
];

export default function Header() {
  const pathname = usePathname();
  const { favorites } = useFavorites();
  const { library } = useGameLibrary();

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-slate-950/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link
          href="/"
          aria-label="GameHub — на главную"
          className="flex shrink-0 items-center gap-2 text-xl font-bold"
        >
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-gradient-to-br from-violet-500 to-fuchsia-500 text-lg">
            🎮
          </span>
          <span className="hidden min-[400px]:inline">
            Game<span className="text-violet-400">Hub</span>
          </span>
        </Link>
        <nav className="flex items-center gap-1 text-sm">
          {links.map((link) => {
            const active =
              link.href === "/"
                ? pathname === "/"
                : pathname.startsWith(link.href);
            const count =
              link.href === "/favorites"
                ? favorites.length
                : link.href === "/library"
                  ? library.length
                  : 0;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                aria-label={link.short ? link.label : undefined}
                className={`whitespace-nowrap rounded-lg px-2.5 py-2 transition-colors sm:px-3 ${
                  link.hideOnMobile ? "hidden sm:block" : ""
                } ${
                  active
                    ? "bg-white/10 text-white"
                    : "text-slate-400 hover:bg-white/5 hover:text-white"
                }`}
              >
                {link.short ? (
                  <>
                    <span className="hidden sm:inline">{link.label}</span>
                    <span aria-hidden="true" className="sm:hidden">
                      {link.short}
                    </span>
                  </>
                ) : (
                  link.label
                )}
                {count > 0 && (
                  <span className="ml-1.5 rounded-full bg-violet-500 px-1.5 py-0.5 text-xs text-white">
                    {count}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
