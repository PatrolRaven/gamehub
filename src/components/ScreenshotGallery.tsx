"use client";

import Image from "next/image";
import { useCallback, useEffect, useId, useRef, useState } from "react";

// Галерея оригинальных иллюстраций игры: большое изображение + лента миниатюр + lightbox.
// Компонент ничего не знает о конкретной игре — получает только список путей
// вида "/game-art/the-witcher-3/scene-01.svg" (файлы лежат в public/).
const FOCUSABLE =
  'button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

export default function ScreenshotGallery({
  title,
  screenshots,
  className = "",
}: {
  title: string;
  screenshots: string[];
  className?: string;
}) {
  const total = screenshots.length;
  const headingId = useId();

  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  // Пути, которые есть в данных, но файл ещё не загружен/не существует.
  const [failed, setFailed] = useState<Record<string, true>>({});

  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);

  const go = useCallback(
    (delta: number) => {
      if (total < 2) return;
      setActive((i) => (i + delta + total) % total);
    },
    [total],
  );

  const close = useCallback(() => {
    setOpen(false);
    // Возвращаем фокус туда, откуда просмотр был открыт.
    const target = lastFocusedRef.current ?? triggerRef.current;
    target?.focus();
  }, []);

  // Клавиатура и блокировка прокрутки фона, пока открыт просмотр.
  useEffect(() => {
    if (!open) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
        return;
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        go(-1);
        return;
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        go(1);
        return;
      }
      // Держим фокус внутри диалога.
      if (e.key === "Tab") {
        const root = dialogRef.current;
        if (!root) return;
        const nodes = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE));
        if (nodes.length === 0) return;
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        const current = document.activeElement;
        if (e.shiftKey && (current === first || !root.contains(current))) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && current === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);
    closeRef.current?.focus();

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, close, go]);

  // Нет иллюстраций — секции нет вовсе.
  if (total === 0) return null;

  const openViewer = () => {
    lastFocusedRef.current = document.activeElement as HTMLElement | null;
    setOpen(true);
  };

  const currentSrc = screenshots[active];
  const currentFailed = Boolean(failed[currentSrc]);

  return (
    <section
      aria-labelledby={headingId}
      className={`mt-10 ${className}`.trim()}
    >
      <h2 id={headingId} className="mb-3 text-xl font-bold">
        Иллюстрации
      </h2>

      <div className="rounded-2xl border border-white/10 bg-slate-900 p-3 sm:p-4">
        <button
          ref={triggerRef}
          type="button"
          onClick={openViewer}
          aria-label={`Открыть иллюстрацию ${active + 1} из ${total} на весь экран`}
          className="group relative block aspect-video w-full cursor-zoom-in overflow-hidden rounded-xl bg-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400"
        >
          {currentFailed ? (
            <span className="absolute inset-0 grid place-items-center px-4 text-center text-sm text-slate-400">
              Не удалось загрузить иллюстрацию
            </span>
          ) : (
            <Image
              src={currentSrc}
              alt={`Скриншот ${active + 1} из ${total} — ${title}`}
              fill
              sizes="(min-width: 1152px) 1104px, 100vw"
              className="object-contain"
              onError={() =>
                setFailed((prev) => ({ ...prev, [currentSrc]: true }))
              }
            />
          )}
          <span className="pointer-events-none absolute right-3 bottom-3 rounded-md bg-black/70 px-2 py-1 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
            Увеличить ⤢
          </span>
        </button>

        <ul
          className="mt-3 flex gap-2 overflow-x-auto pb-1 sm:gap-3"
          aria-label="Миниатюры иллюстраций"
        >
          {screenshots.map((src, index) => {
            const isActive = index === active;
            return (
              <li key={`${src}-${index}`} className="shrink-0">
                <button
                  type="button"
                  onClick={() => setActive(index)}
                  aria-label={`Показать иллюстрацию ${index + 1} из ${total}`}
                  aria-current={isActive ? "true" : undefined}
                  className={`relative block h-16 w-24 overflow-hidden rounded-lg border-2 bg-black transition sm:h-20 sm:w-32 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400 ${
                    isActive
                      ? "border-violet-400"
                      : "border-white/10 opacity-60 hover:opacity-100"
                  }`}
                >
                  {failed[src] ? (
                    <span className="absolute inset-0 grid place-items-center text-xs text-slate-500">
                      —
                    </span>
                  ) : (
                    <Image
                      src={src}
                      alt=""
                      fill
                      sizes="128px"
                      className="object-cover"
                      onError={() =>
                        setFailed((prev) => ({ ...prev, [src]: true }))
                      }
                    />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {open && (
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={`Просмотр иллюстраций: ${title}`}
          className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-6"
        >
          {/* Отдельный фон: клик по нему закрывает, клик по изображению и кнопкам — нет. */}
          <div
            className="absolute inset-0 bg-black/90 backdrop-blur-sm"
            onClick={close}
            aria-hidden="true"
          />

          {/* pointer-events: клики по самому изображению и по кнопкам не доходят до фона. */}
          <div className="pointer-events-none relative z-10 flex w-full max-w-5xl flex-col items-center gap-3">
            <div className="pointer-events-auto relative aspect-video w-full overflow-hidden rounded-xl border border-white/10 bg-black">
              {currentFailed ? (
                <span className="absolute inset-0 grid place-items-center px-4 text-center text-sm text-slate-400">
                  Не удалось загрузить иллюстрацию
                </span>
              ) : (
                <Image
                  src={currentSrc}
                  alt={`Скриншот ${active + 1} из ${total} — ${title}`}
                  fill
                  sizes="(min-width: 1024px) 1024px, 100vw"
                  className="object-contain"
                />
              )}
            </div>

            <div className="pointer-events-auto flex w-full items-center justify-center gap-3">
              {total > 1 && (
                <button
                  type="button"
                  onClick={() => go(-1)}
                  aria-label="Предыдущая иллюстрация"
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/10 text-xl text-white transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400"
                >
                  ‹
                </button>
              )}
              <span
                aria-live="polite"
                className="min-w-16 text-center text-sm text-slate-300 tabular-nums"
              >
                {active + 1} / {total}
              </span>
              {total > 1 && (
                <button
                  type="button"
                  onClick={() => go(1)}
                  aria-label="Следующая иллюстрация"
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/10 text-xl text-white transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400"
                >
                  ›
                </button>
              )}
            </div>
          </div>

          <button
            ref={closeRef}
            type="button"
            onClick={close}
            aria-label="Закрыть просмотр"
            className="absolute top-3 right-3 z-20 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-xl text-white transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400"
          >
            ✕
          </button>
        </div>
      )}
    </section>
  );
}
