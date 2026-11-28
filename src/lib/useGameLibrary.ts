"use client";

import { LOGOUT_PENDING_COOKIE } from "./auth/logoutState";
import { useCallback, useSyncExternalStore } from "react";

import {
  accountScope,
  applyOperation,
  guestImports,
  makeOperation,
  nextOperation,
  isField,
  refreshConflict,
  type OperationResult,
  type LibraryConflict,
  reconcileLibrary,
  VALID_STATUSES,
  type LibraryChange,
  type LibraryEntry,
  type LibraryOperation,
  type LibraryStatus,
} from "./libraryModel";

export type { LibraryEntry, LibraryStatus } from "./libraryModel";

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
const DATABASE = "gamehub-library";
const STORE = "libraries";
const GUEST_SCOPE = accountScope(null);
const ACCOUNT_KEY = "gamehub:library-account";
const SIGNED_OUT = "signed-out";
const SYNC_INTERVAL = 15_000;
const REQUEST_TIMEOUT = 8_000;
const HISTORY_LIMIT = 100;

const EMPTY: LibraryEntry[] = [];
const EMPTY_HISTORY: HistoryEvent[] = [];
const VALID_TYPES: HistoryType[] = ["added", "status", "removed"];

function isStatus(value: unknown): value is LibraryStatus {
  return (
    typeof value === "string" && VALID_STATUSES.includes(value)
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
    const versions = record.versions as Partial<NonNullable<LibraryEntry["versions"]>> | undefined;
    if (versions && typeof versions.status === "string" && typeof versions.rating === "string" &&
        typeof versions.minutes === "string") {
      entry.versions = { status: versions.status, rating: versions.rating, minutes: versions.minutes };
    }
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


interface LibraryData {
  library: LibraryEntry[];
  history: HistoryEvent[];
  queue?: LibraryOperation[];
  syncVersion?: number;
  server?: LibraryEntry[];
  conflicts?: LibraryConflict[];
}

interface Snapshot extends Pick<LibraryData, "library" | "history"> {
  status: "loading" | "ready" | "error";
  error: string | null;
  account: boolean;
  canImport: boolean;
  pendingCount: number;
  conflicts: LibraryConflict[];
  syncError: string | null;
}

type Mutation = (data: LibraryData) => LibraryData;

const INITIAL: Snapshot = {
  library: EMPTY,
  history: EMPTY_HISTORY,
  status: "loading",
  error: null,
  account: false,
  canImport: false,
  pendingCount: 0,
  conflicts: [],
  syncError: null,
};
let snapshot = INITIAL;
let activeUser: string | null | undefined;
let generation = 0;
let localAccountMarker: string | null | undefined;
let syncing = false;
let syncRequested = false;
let timer: number | undefined;
let pending = Promise.resolve();
let channel: BroadcastChannel | undefined;
const listeners = new Set<() => void>();

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DATABASE, 1);
    let blocked = false;
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE);
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => {
      blocked = true;
      reject(new Error("Library database upgrade is blocked"));
    };
    request.onsuccess = () => {
      const db = request.result;
      if (blocked) {
        db.close();
        return;
      }
      db.onversionchange = () => db.close();
      resolve(db);
    };
  });
}

async function accessLibrary(scope: string, mutate?: Mutation): Promise<LibraryData> {
  const db = await openDatabase();
  try {
    return await new Promise<LibraryData>((resolve, reject) => {
      const transaction = db.transaction(STORE, "readwrite");
      const store = transaction.objectStore(STORE);
      const request = store.get(scope);
      let data: LibraryData;
      let failure: unknown;

      transaction.oncomplete = () => resolve(data);
      transaction.onabort = () => reject(failure ?? transaction.error);

      request.onsuccess = () => {
        try {
          // A saved record, even an empty one, marks a completed import.
          // Check and populate it inside the same transaction across tabs.
          const stored = request.result as LibraryData | undefined;
          const current = stored ?? (scope === GUEST_SCOPE
            ? {
                library: parseEntries(window.localStorage.getItem(STORAGE_KEY)),
                history: parseHistory(window.localStorage.getItem(HISTORY_KEY)),
              }
            : { library: EMPTY, history: EMPTY_HISTORY });
          data = mutate ? mutate(current) : current;
          if (!stored || data !== stored) store.put(data, scope);
        } catch (error) {
          failure = error;
          transaction.abort();
        }
      };
    });
  } finally {
    db.close();
  }
}

function publish(next: Snapshot) {
  snapshot = next;
  listeners.forEach((listener) => listener());
}

function readAccountMarker() {
  if (localAccountMarker !== undefined) return localAccountMarker;
  try {
    return window.localStorage.getItem(ACCOUNT_KEY);
  } catch {
    return null;
  }
}

function writeAccountMarker(value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(ACCOUNT_KEY);
    else window.localStorage.setItem(ACCOUNT_KEY, value);
    localAccountMarker = undefined;
  } catch {
    // Without persistent browser storage the current tab can still sign out.
    localAccountMarker = value;
  }
}

function selectUser(userId: string | null | undefined, force = false) {
  if (!force && userId === activeUser) return;
  activeUser = userId;
  generation++;
  publish(INITIAL);
}

export function libraryLogin() {
  writeAccountMarker(null);
  selectUser(undefined, true);
  channel?.postMessage("auth");
  refresh();
}

export function libraryLogout() {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = LOGOUT_PENDING_COOKIE + "=1; Path=/; Max-Age=2592000; SameSite=Lax" + secure;
  writeAccountMarker(SIGNED_OUT);
  selectUser(null, true);
  channel?.postMessage("auth");
  refresh();
}

function authChanged() {
  selectUser(readAccountMarker() === SIGNED_OUT ? null : undefined, true);
  refresh();
}

function onStorage(event: StorageEvent) {
  if (event.key !== ACCOUNT_KEY && event.key !== null) return;
  localAccountMarker = undefined;
  authChanged();
}

async function showLibrary(user: string | null, data: LibraryData, version: number) {
  const guest = user !== null && data.syncVersion !== undefined
    ? await accessLibrary(GUEST_SCOPE).catch(() => null)
    : null;
  if (version !== generation) return;
  publish({
    library: data.library,
    history: data.history,
    status: "ready",
    error: null,
    account: user !== null,
    canImport: guest !== null && guestImports(guest.library, data.library).length > 0,
    pendingCount: (data.queue?.length ?? 0) - (data.conflicts?.length ?? 0),
    conflicts: data.conflicts ?? [],
    syncError: snapshot.syncError,
  });
}

function enqueue(mutate?: Mutation) {
  const user = activeUser;
  if (user === undefined) return;
  const version = generation;
  const scope = accountScope(user);

  pending = pending.then(async () => {
    if (version !== generation && !mutate) return;
    try {
      const data = await accessLibrary(scope, mutate);
      if (mutate) channel?.postMessage("data");
      if (version === generation) await showLibrary(user, data, version);
    } catch {
      if (version !== generation) return;
      publish({
        ...snapshot,
        status: snapshot.status === "ready" ? "ready" : "error",
        error: mutate
          ? "Не удалось сохранить изменение библиотеки."
          : "Не удалось загрузить библиотеку из хранилища браузера.",
      });
      return;
    }
    if (mutate && user !== null && version === generation) refresh();
  });
}

function request(path: string, options?: RequestInit) {
  return fetch(path, {
    cache: "no-store",
    credentials: "same-origin",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT),
    ...options,
  });
}

async function synchronize() {
  const authVersion = generation;
  const marker = readAccountMarker();
  let user = marker === SIGNED_OUT ? null : marker;
  let confirmed = false;

  if (marker !== SIGNED_OUT && navigator.onLine) {
    try {
      const response = await request("/api/auth/session");
      if (response.ok) {
        const session = (await response.json()) as { userId: string | null };
        if (session.userId !== null && typeof session.userId !== "string") {
          throw new Error("Invalid session response");
        }
        user = session.userId;
        confirmed = true;
      } else {
        throw new Error("Session unavailable");
      }
    } catch {
      // Only use the remembered account when the session cannot be checked.
    }
  }

  if (generation !== authVersion || readAccountMarker() !== marker) return;
  if (confirmed && marker !== user) writeAccountMarker(user);
  selectUser(user);

  const version = generation;
  const scope = accountScope(user);
  enqueue();
  await pending;
  if (version !== generation || user === null) return;

  try {
    if (!confirmed) throw new Error("Offline");
    const current = await accessLibrary(scope);
    const sent = nextOperation(current.queue ?? [], current.conflicts ?? []);
    let conflict: LibraryConflict | undefined;
    const headers = { "x-gamehub-account": user, "Content-Type": "application/json" };
    const checkResponse = (response: Response) => {
      if (response.status === 401 || response.status === 409) {
        if (version === generation && readAccountMarker() === user) {
          writeAccountMarker(null);
          selectUser(undefined);
          syncRequested = true;
        }
      }
      if (!response.ok) throw new Error("Library sync failed");
    };

    if (version !== generation || readAccountMarker() !== user) return;
    if (sent) {
      const posted = await request("/api/library", {
        method: "POST", headers, body: JSON.stringify([sent]),
      });
      if (posted.status === 409) {
        const body = await posted.json();
        if (body.error === "account_changed") checkResponse(posted);
        const result = body.results?.[0] as OperationResult | undefined;
        if (result?.id !== sent.id ||
          (result.error !== "field_conflict" && result.error !== "operation_id_reused" && result.error !== "legacy_receipt")) {
          throw new Error("Invalid conflict response");
        }
        conflict = { ...result, operation: sent, localEntry: current.library.find(entry => entry.slug === sent.slug) };
      } else {
        checkResponse(posted);
      }
    }
    if (version !== generation || readAccountMarker() !== user) return;
    const response = await request("/api/library", { headers });
    checkResponse(response);
    const result = (await response.json()) as { library: LibraryEntry[] };
    if (!Array.isArray(result.library)) throw new Error("Invalid library response");
    const server = parseEntries(JSON.stringify(result.library));
    const acknowledged = new Set(sent && !conflict ? [sent.id] : []);

    pending = pending.then(async () => {
      if (version !== generation || readAccountMarker() !== user) return;
      let changed = false;
      const data = await accessLibrary(scope, (latest) => {
        // Another tab may have already reconciled a newer server response.
        if (latest.syncVersion !== current.syncVersion) return latest;
        const next = reconcileLibrary(server, latest.queue ?? [], acknowledged);
        const conflicts = latest.conflicts ?? [];
        const retained = conflict && next.queue.some(op => op.id === conflict?.id)
          ? [...conflicts.filter(item => item.id !== conflict?.id), conflict]
          : conflicts;
        const refreshed = retained.map(item => refreshConflict(item, server));
        if (
          latest.syncVersion !== undefined && !sent &&
          JSON.stringify(server) === JSON.stringify(latest.server) &&
          refreshed.every((item, index) => item === conflicts[index])
        ) {
          return latest;
        }
        changed = true;
        return { ...latest, ...next, server, conflicts: refreshed,
          syncVersion: (latest.syncVersion ?? 0) + 1 };
      });
      if (changed) channel?.postMessage("data");
      await showLibrary(user, data, version);
      if (version === generation && snapshot.syncError) {
        publish({ ...snapshot, syncError: null });
      }
      if (sent && nextOperation(data.queue ?? [], data.conflicts ?? [])) syncRequested = true;
    }).catch(() => {
      if (version === generation) {
        publish({ ...snapshot, syncError: "Не удалось сохранить результат синхронизации." });
      }
    });
    await pending;
  } catch {
    if (version === generation) {
      publish({ ...snapshot, syncError: "Синхронизация недоступна. Повторим при подключении." });
    }
  }
}

function refresh() {
  syncRequested = true;
  if (syncing) return;
  syncing = true;
  void (async () => {
    try {
      while (syncRequested && listeners.size > 0) {
        syncRequested = false;
        await synchronize();
      }
    } finally {
      syncing = false;
    }
  })();
}

export function subscribeLibrary(callback: () => void) {
  listeners.add(callback);
  if (listeners.size === 1) {
    if (typeof BroadcastChannel !== "undefined") {
      channel = new BroadcastChannel(DATABASE);
      channel.onmessage = ({ data }) => {
        if (data === "auth") authChanged();
        if (data === "data") enqueue();
      };
    }
    window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh);
    window.addEventListener("storage", onStorage);
    timer = window.setInterval(() => {
      if (document.visibilityState === "visible") refresh();
    }, SYNC_INTERVAL);
    refresh();
  }

  return () => {
    listeners.delete(callback);
    if (listeners.size === 0) {
      channel?.close();
      channel = undefined;
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("online", refresh);
      window.removeEventListener("storage", onStorage);
    }
  };
}

export function getLibraryAccount() {
  return activeUser;
}

function getSnapshot() {
  return snapshot;
}

function getServerSnapshot() {
  return INITIAL;
}

export function formatPlaytime(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} м`;
  if (rest === 0) return `${hours} ч`;
  return `${hours} ч ${rest} м`;
}

function changeLibrary(makeChange: (data: LibraryData) => LibraryChange) {
  const account = activeUser != null;
  enqueue((data) => {
    const change = makeChange(data);
    const op = account ? makeOperation(change, data.library, crypto.randomUUID()) : undefined;
    const library = applyOperation(data.library, op ?? change);
    if (library === data.library) return data;
    let history = data.history;
    const { kind, slug } = change;
    const at = Date.now();
    if (kind === "add") history = [{ type: "added", slug, status: change.entry.status, at }, ...history];
    if (kind === "status") history = [{ type: "status", slug, status: change.status, at }, ...history];
    if (kind === "remove") history = [{ type: "removed", slug, at }, ...history];
    return {
      ...data,
      library,
      history: history.slice(0, HISTORY_LIMIT),
      queue: op ? [...(data.queue ?? []), op] : undefined,
    };
  });
}

function add(slug: string, status: LibraryStatus = "want") {
  changeLibrary(({ library }) =>
    library.some((entry) => entry.slug === slug)
      ? { kind: "status", slug, status }
      : { kind: "add", slug, entry: { slug, status, addedAt: Date.now() } },
  );
}

function setStatus(slug: string, status: LibraryStatus) {
  changeLibrary(() => ({ kind: "status", slug, status }));
}

function remove(slug: string) {
  changeLibrary(() => ({ kind: "remove", slug }));
}

function setRating(slug: string, rating: number | undefined) {
  const value = typeof rating === "number" && rating >= 1 && rating <= 10
    ? Math.round(rating)
    : null;
  changeLibrary(() => ({ kind: "rating", slug, value }));
}

function setMinutes(slug: string, minutes: number | undefined) {
  const value = typeof minutes === "number" && Number.isFinite(minutes) && minutes > 0
    ? Math.min(Math.floor(minutes), 2147483647) || null
    : null;
  changeLibrary(() => ({ kind: "minutes", slug, value }));
}

async function importGuest() {
  if (activeUser == null) return;
  const version = generation;
  let guest: LibraryData;
  try {
    guest = await accessLibrary(GUEST_SCOPE);
  } catch {
    if (version === generation) publish({ ...snapshot, error: "Не удалось прочитать гостевую библиотеку." });
    return;
  }
  if (version !== generation) return;
  enqueue((data) => {
    const changes = guestImports(guest.library, data.library);
    if (!changes.length) return data;
    const at = Date.now();
    const operations = changes.map(change => makeOperation(change, data.library, crypto.randomUUID()));
    const history = changes.map(({ slug }): HistoryEvent => ({ type: "added", slug, at }));
    return {
      ...data,
      library: operations.reduce(applyOperation, data.library),
      history: [...history, ...data.history].slice(0, HISTORY_LIMIT),
      queue: [...(data.queue ?? []), ...operations],
    };
  });
}

function resolveConflict(id: string, useLocal: boolean, seenVersion?: string | null) {
  if (activeUser == null) return;
  enqueue(data => {
    const conflict = data.conflicts?.find(item => item.id === id);
    if (!conflict || !data.server) return data;
    if (useLocal && conflict.version !== seenVersion) return data;
    const op = conflict.operation;
    const queue = (data.queue ?? []).slice();
    const index = queue.findIndex(item => item.id === id);
    if (index < 0) return data;
    let replacement: LibraryOperation | undefined;
    if (!useLocal) {
      queue.splice(index, 1);
    } else if (isField(op.kind) && conflict.version === null) {
      if (!conflict.localEntry) return data;
      const entry = applyOperation([conflict.localEntry], op)[0];
      replacement = { kind: "add", slug: op.slug, entry, id: crypto.randomUUID() };
    } else {
      replacement = { ...op, id: crypto.randomUUID() };
      if (isField(op.kind) && conflict.version) replacement.expectedVersion = conflict.version;
    }
    if (replacement) {
      queue[index] = replacement;
      for (let i = index + 1; i < queue.length; i++) {
        const dependent = queue[i];
        // These edits were held behind the conflict and have never been sent.
        if (dependent.slug === op.slug && dependent.expectedVersion === id) {
          queue[i] = { ...dependent, expectedVersion: replacement.id };
        }
      }
    }
    return { ...data, queue, library: queue.reduce(applyOperation, data.server),
      conflicts: data.conflicts?.filter(item => item.id !== id), syncVersion: (data.syncVersion ?? 0) + 1 };
  });
}

export function useGameLibrary() {
  const data = useSyncExternalStore(subscribeLibrary, getSnapshot, getServerSnapshot);
  const { library } = data;
  const getEntry = useCallback(
    (slug: string) => library.find((entry) => entry.slug === slug),
    [library],
  );

  return {
    ...data,
    add,
    setStatus,
    remove,
    setRating,
    setMinutes,
    getEntry,
    importGuest,
    resolveConflict,
    retry: refresh,
  };
}
