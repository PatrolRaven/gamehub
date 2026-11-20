"use client";

import { useCallback, useSyncExternalStore } from "react";

// Личная библиотека игр. Хранится в localStorage, но доступ идёт через
// интерфейс LibraryStorage — позже его можно заменить облачным
// (setLibraryStorage), не трогая компоненты.
export type LibraryStatus = "want" | "playing" | "completed" | "dropped";

export interface LibraryEntry {
  slug: string;
  status: LibraryStatus;
  addedAt: number;
  // Личная оценка 1–10 (не путать с рейтингом каталога).
  rating?: number;
  // Проведённое время в минутах.
  minutes?: number;
}

export type HistoryType = "added" | "status" | "removed";

export interface HistoryEvent {
  type: HistoryType;
  slug: string;
  status?: LibraryStatus;
  at: number;
}

export const LIBRARY_STATUSES: { id: LibraryStatus; label: string }[] = [
  { id: "want", label: "Хочу пройти" },
  { id: "playing", label: "Играю" },
  { id: "completed", label: "Пройдено" },
  { id: "dropped", label: "Заброшено" },
];

export const LIBRARY_STATUS_LABELS: Record<LibraryStatus, string> = {
  want: "Хочу пройти",
  playing: "Играю",
  completed: "Пройдено",
  dropped: "Заброшено",
};

export const HISTORY_LABELS: Record<HistoryType, string> = {
  added: "Добавлено в библиотеку",
  status: "Смена статуса",
  removed: "Удалено из библиотеки",
};

const STORAGE_KEY = "gamehub:library";
const HISTORY_KEY = "gamehub:library-history";
const EVENT = "gamehub:library-change";
const HISTORY_LIMIT = 100;

const EMPTY: LibraryEntry[] = [];
const EMPTY_HISTORY: HistoryEvent[] = [];
const VALID_STATUSES: LibraryStatus[] = [
  "want",
  "playing",
  "completed",
  "dropped",
];
const VALID_TYPES: HistoryType[] = ["added", "status", "removed"];

function isStatus(value: unknown): value is LibraryStatus {
  return (
    typeof value === "string" && (VALID_STATUSES as string[]).includes(value)
  );
}

function isType(value: unknown): value is HistoryType {
  return typeof value === "string" && (VALID_TYPES as string[]).includes(value);
}

// Разбор хранилища: мусор, дубли и неверные статусы отбрасываем.
// Старые записи без rating/minutes читаются как есть — совместимость сохранена.
function parseEntries(raw: string | null): LibraryEntry[] {
  if (!raw) return EMPTY;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return EMPTY;
  }
  if (!Array.isArray(data)) return EMPTY;

  const seen = new Set<string>();
  const entries: LibraryEntry[] = [];
  for (const item of data) {
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    const slug = record.slug;
    if (typeof slug !== "string" || slug.length === 0 || seen.has(slug)) continue;
    if (!isStatus(record.status)) continue;
    seen.add(slug);

    const entry: LibraryEntry = {
      slug,
      status: record.status,
      addedAt: typeof record.addedAt === "number" ? record.addedAt : 0,
    };
    const rating = record.rating;
    if (
      typeof rating === "number" &&
      Number.isInteger(rating) &&
      rating >= 1 &&
      rating <= 10
    ) {
      entry.rating = rating;
    }
    const minutes = record.minutes;
    if (typeof minutes === "number" && Number.isFinite(minutes) && minutes > 0) {
      entry.minutes = Math.floor(minutes);
    }
    entries.push(entry);
  }
  return entries.length > 0 ? entries : EMPTY;
}

function parseHistory(raw: string | null): HistoryEvent[] {
  if (!raw) return EMPTY_HISTORY;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return EMPTY_HISTORY;
  }
  if (!Array.isArray(data)) return EMPTY_HISTORY;

  const events: HistoryEvent[] = [];
  for (const item of data) {
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    if (typeof record.slug !== "string" || !record.slug) continue;
    if (!isType(record.type)) continue;
    const event: HistoryEvent = {
      type: record.type,
      slug: record.slug,
      at: typeof record.at === "number" ? record.at : 0,
    };
    if (isStatus(record.status)) event.status = record.status;
    events.push(event);
  }
  return events.length > 0 ? events : EMPTY_HISTORY;
}

export interface LibraryStorage {
  read(): LibraryEntry[];
  write(entries: LibraryEntry[]): void;
  readHistory(): HistoryEvent[];
  writeHistory(events: HistoryEvent[]): void;
}

let cachedRaw: string | null = null;
let cachedValue: LibraryEntry[] = EMPTY;
let cachedHistoryRaw: string | null = null;
let cachedHistory: HistoryEvent[] = EMPTY_HISTORY;

function readKey(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeKey(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Приватный режим или переполнение хранилища — молча пропускаем.
  }
}

export const localStorageLibrary: LibraryStorage = {
  read() {
    const raw = readKey(STORAGE_KEY);
    if (raw === cachedRaw) return cachedValue;
    cachedRaw = raw;
    cachedValue = parseEntries(raw);
    return cachedValue;
  },
  write(entries) {
    writeKey(STORAGE_KEY, JSON.stringify(entries));
  },
  readHistory() {
    const raw = readKey(HISTORY_KEY);
    if (raw === cachedHistoryRaw) return cachedHistory;
    cachedHistoryRaw = raw;
    cachedHistory = parseHistory(raw);
    return cachedHistory;
  },
  writeHistory(events) {
    writeKey(HISTORY_KEY, JSON.stringify(events.slice(0, HISTORY_LIMIT)));
  },
};

// Точка замены хранилища на облачное: setLibraryStorage(cloudStorage).
let activeStorage: LibraryStorage = localStorageLibrary;

export function setLibraryStorage(next: LibraryStorage) {
  activeStorage = next;
}

function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function getSnapshot(): LibraryEntry[] {
  return activeStorage.read();
}

function getHistorySnapshot(): HistoryEvent[] {
  return activeStorage.readHistory();
}

function commit(entries: LibraryEntry[], event: HistoryEvent) {
  activeStorage.write(entries);
  const history = [event, ...activeStorage.readHistory()].slice(0, HISTORY_LIMIT);
  activeStorage.writeHistory(history);
  window.dispatchEvent(new Event(EVENT));
}

export function formatPlaytime(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} м`;
  if (rest === 0) return `${hours} ч`;
  return `${hours} ч ${rest} м`;
}

export function useGameLibrary() {
  const library = useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);
  const history = useSyncExternalStore(
    subscribe,
    getHistorySnapshot,
    () => EMPTY_HISTORY,
  );

  const add = useCallback((slug: string, status: LibraryStatus = "want") => {
    const current = activeStorage.read();
    const existing = current.find((entry) => entry.slug === slug);
    const entry: LibraryEntry = existing
      ? { ...existing, status }
      : { slug, status, addedAt: Date.now() };
    const next = existing
      ? current.map((item) => (item.slug === slug ? entry : item))
      : [...current, entry];
    commit(next, {
      type: existing ? "status" : "added",
      slug,
      status,
      at: Date.now(),
    });
  }, []);

  const setStatus = useCallback((slug: string, status: LibraryStatus) => {
    const next = activeStorage
      .read()
      .map((entry) => (entry.slug === slug ? { ...entry, status } : entry));
    commit(next, { type: "status", slug, status, at: Date.now() });
  }, []);

  const remove = useCallback((slug: string) => {
    const next = activeStorage.read().filter((entry) => entry.slug !== slug);
    commit(next, { type: "removed", slug, at: Date.now() });
  }, []);

  // Оценка и время меняются без записи в историю.
  const patch = useCallback(
    (slug: string, changes: Partial<Pick<LibraryEntry, "rating" | "minutes">>) => {
      const next = activeStorage
        .read()
        .map((entry) => (entry.slug === slug ? { ...entry, ...changes } : entry));
      activeStorage.write(next);
      window.dispatchEvent(new Event(EVENT));
    },
    [],
  );

  const setRating = useCallback(
    (slug: string, rating: number | undefined) => {
      const value =
        typeof rating === "number" && rating >= 1 && rating <= 10
          ? Math.round(rating)
          : undefined;
      patch(slug, { rating: value });
    },
    [patch],
  );

  const setMinutes = useCallback(
    (slug: string, minutes: number | undefined) => {
      const value =
        typeof minutes === "number" && Number.isFinite(minutes) && minutes > 0
          ? Math.floor(minutes)
          : undefined;
      patch(slug, { minutes: value });
    },
    [patch],
  );

  const getEntry = useCallback(
    (slug: string) => library.find((entry) => entry.slug === slug),
    [library],
  );

  return {
    library,
    history,
    add,
    setStatus,
    remove,
    setRating,
    setMinutes,
    getEntry,
  };
}
