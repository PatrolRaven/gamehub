import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <p className="text-7xl font-black text-violet-500">404</p>
      <h1 className="mt-4 text-2xl font-bold">Страница не найдена</h1>
      <p className="mt-2 text-slate-400">
        Похоже, эта игра ещё не вышла — или такой страницы просто нет.
      </p>
      <Link
        href="/"
        className="mt-8 rounded-xl bg-violet-600 px-5 py-2.5 font-medium text-white hover:bg-violet-500"
      >
        На главную
      </Link>
    </div>
  );
}
