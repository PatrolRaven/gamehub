"use client";

import { useSyncExternalStore } from "react";
import { missingFavorites } from "./favoritesModel";
import { getLibraryAccount, subscribeLibrary } from "./useGameLibrary";

const GUEST_KEY = "gamehub:favorites";
const CACHE_PREFIX = GUEST_KEY + ":account:";
const EMPTY: string[] = [];

interface Snapshot {
  favorites: string[];
  status: "loading" | "ready" | "error";
  busy: boolean;
  error: string | null;
  writeError: string | null;
  canImport: boolean;
}

const INITIAL: Snapshot = {
  favorites: EMPTY, status: "loading", busy: false, error: null, writeError: null, canImport: false,
};
let snapshot = INITIAL;
let account: string | null | undefined;
let generation = 0;
let onlineConfirmed = false;
let allowCachedAccount = true;
let stopLibrary: (() => void) | undefined;
const listeners = new Set<() => void>();

function publish(next: Snapshot) {
  snapshot = next;
  listeners.forEach((notify) => notify());
}

function read(key: string): string[] | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return null;
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.filter((slug): slug is string => typeof slug === "string") : null;
  } catch {
    return null;
  }
}

function show(favorites: string[], changes: Partial<Snapshot> = {}) {
  publish({
    ...snapshot,
    favorites,
    status: "ready",
    canImport: typeof account === "string" && onlineConfirmed &&
      missingFavorites(read(GUEST_KEY) ?? EMPTY, favorites).length > 0,
    ...changes,
  });
}

function updateAccount() {
  const next = getLibraryAccount();
  if (account === next) return;
  account = next;
  generation++;
  onlineConfirmed = false;
  allowCachedAccount = true;
  publish(INITIAL);
  refresh();
}

async function send(user: string, change?: { slugs: string[]; favorite: boolean }) {
  const version = generation;
  publish({ ...snapshot, busy: true, error: null, writeError: null });
  try {
    const response = await fetch("/api/favorites", {
      method: change ? "POST" : "GET",
      headers: { "x-gamehub-account": user, "Content-Type": "application/json" },
      body: change ? JSON.stringify(change) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (version !== generation) return;
    if (response.status === 401 || response.status === 409) {
      onlineConfirmed = false;
      allowCachedAccount = false;
      publish({ ...INITIAL, status: "error", error: "Сессия изменилась. Обновите страницу." });
      return;
    }
    if (!response.ok) throw new Error("Favorites request failed");
    const { favorites } = await response.json() as { favorites: string[] };
    if (version !== generation) return;
    if (!Array.isArray(favorites) || !favorites.every((slug) => typeof slug === "string")) {
      throw new Error("Invalid favorites response");
    }
    try {
      window.localStorage.setItem(CACHE_PREFIX + user, JSON.stringify(favorites));
    } catch {
      // Server data remains available for this tab.
    }
    onlineConfirmed = true;
    allowCachedAccount = true;
    show(favorites, { busy: false });
  } catch {
    if (version !== generation) return;
    onlineConfirmed = false;
    publish({
      ...snapshot,
      status: snapshot.status === "ready" ? "ready" : "error",
      busy: false,
      error: "Избранное аккаунта недоступно. Повторите при подключении.",
      writeError: change ? "Не удалось подтвердить изменение избранного." : null,
      canImport: false,
    });
  }
}

function refresh() {
  if (account === null) {
    show(read(GUEST_KEY) ?? EMPTY);
  } else if (typeof account === "string" && !snapshot.busy) {
    if (allowCachedAccount && snapshot.status !== "ready") {
      const cached = read(CACHE_PREFIX + account);
      if (cached) show(cached);
    }
    void send(account);
  }
}

function onStorage(event: StorageEvent) {
  if (account === null && event.key === GUEST_KEY) refresh();
  if (typeof account === "string" && event.key === CACHE_PREFIX + account && allowCachedAccount && !snapshot.busy) {
    const favorites = read(event.key);
    if (favorites) show(favorites);
  }
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  if (listeners.size === 1) {
    stopLibrary = subscribeLibrary(updateAccount);
    updateAccount();
    window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh);
    window.addEventListener("storage", onStorage);
  }
  return () => {
    listeners.delete(notify);
    if (listeners.size === 0) {
      stopLibrary?.();
      window.removeEventListener("focus", refresh);
      window.removeEventListener("online", refresh);
      window.removeEventListener("storage", onStorage);
      account = undefined;
      generation++;
      snapshot = INITIAL;
    }
  };
}

function toggle(slug: string) {
  if (snapshot.status !== "ready" || snapshot.busy) return;
  if (typeof account === "string") {
    void send(account, { slugs: [slug], favorite: !snapshot.favorites.includes(slug) });
  } else if (account === null) {
    const current = read(GUEST_KEY) ?? EMPTY;
    const next = current.includes(slug) ? current.filter((item) => item !== slug) : [...current, slug];
    try {
      window.localStorage.setItem(GUEST_KEY, JSON.stringify(next));
      show(next, { error: null, writeError: null });
    } catch {
      publish({ ...snapshot, writeError: "Не удалось сохранить избранное в браузере." });
    }
  }
}

function importGuest() {
  if (typeof account !== "string" || snapshot.busy || !snapshot.canImport) return;
  const slugs = missingFavorites(read(GUEST_KEY) ?? EMPTY, snapshot.favorites).slice(0, 100);
  if (slugs.length) void send(account, { slugs, favorite: true });
}

function getSnapshot() {
  return snapshot;
}

function getServerSnapshot() {
  return INITIAL;
}

export function useFavorites() {
  const data = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return {
    ...data,
    toggle,
    importGuest,
    retry: refresh,
    isFavorite: (slug: string) => data.favorites.includes(slug),
  };
}
