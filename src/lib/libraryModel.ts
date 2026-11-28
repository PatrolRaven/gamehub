export type LibraryStatus = "want" | "playing" | "completed" | "dropped";

export type LibraryField = "status" | "rating" | "minutes";
export type FieldVersions = Record<LibraryField, string>;

export interface LibraryEntry {
  versions?: FieldVersions;
  slug: string;
  status: LibraryStatus;
  addedAt: number;
  rating?: number;
  minutes?: number;
}

export const VALID_STATUSES: readonly string[] = ["want", "playing", "completed", "dropped"];

type Change =
  | { kind: "add" | "import"; entry: LibraryEntry }
  | { kind: "remove" }
  | { kind: "status"; status: LibraryStatus }
  | { kind: "rating"; value: number | null }
  | { kind: "minutes"; value: number | null };

export type LibraryChange = Change & { slug: string };
export type LibraryOperation = LibraryChange & { id: string; expectedVersion?: string };

export interface OperationResult {
  id: string;
  error?: "field_conflict" | "operation_id_reused" | "legacy_receipt";
  value?: string | number | null;
  version?: string | null;
}

export type LibraryConflict = OperationResult & { operation: LibraryOperation; localEntry?: LibraryEntry };

export function isField(kind: LibraryChange["kind"]): kind is LibraryField {
  return kind === "status" || kind === "rating" || kind === "minutes";
}

export function refreshConflict(conflict: LibraryConflict, server: LibraryEntry[]): LibraryConflict {
  const { slug, kind } = conflict.operation;
  if (!isField(kind)) return conflict;
  const entry = server.find(item => item.slug === slug);
  const version = entry?.versions?.[kind] ?? null;
  const value = entry?.[kind] ?? null;
  return conflict.version === version && conflict.value === value ? conflict : { ...conflict, version, value };
}

export function makeOperation(change: LibraryChange, library: LibraryEntry[], id: string): LibraryOperation {
  const token = isField(change.kind)
    ? library.find(entry => entry.slug === change.slug)?.versions?.[change.kind]
    : undefined;
  return token ? { ...change, id, expectedVersion: token } : { ...change, id };
}

// A paused field must not block unrelated games or independent fields.
// Keep ordering across structural operations such as removing the same game.
export function nextOperation(queue: LibraryOperation[], conflicts: LibraryConflict[]) {
  const blockedIds = new Set(conflicts.map(({ id }) => id));
  const paused: LibraryOperation[] = [];
  for (const op of queue) {
    if (blockedIds.has(op.id) || paused.some(previous => previous.slug === op.slug &&
      (previous.kind === op.kind || !isField(op.kind) || !isField(previous.kind)))) {
      paused.push(op);
    } else {
      return op;
    }
  }
}


export function accountScope(userId: string | null) {
  return userId === null ? "guest" : "user:" + userId;
}

export function matchesAccount(sessionUserId: string, expectedUserId: string | null) {
  return sessionUserId === expectedUserId;
}

export function guestImports(guest: LibraryEntry[], account: LibraryEntry[]): LibraryChange[] {
  const existing = new Set(account.map(({ slug }) => slug));
  return guest
    .filter(({ slug }) => !existing.has(slug))
    .map((entry) => ({ kind: "import", slug: entry.slug, entry }));
}

export function applyOperation(library: LibraryEntry[], change: LibraryChange): LibraryEntry[] {
  const existing = library.find((entry) => entry.slug === change.slug);
  if (change.kind === "add" || change.kind === "import") {
    if (existing) return library;
    const entry = "id" in change && typeof change.id === "string"
      ? { ...change.entry, versions: { status: change.id, rating: change.id, minutes: change.id } }
      : change.entry;
    return [...library, entry];
  }
  if (!existing) return library;
  if (change.kind === "remove") return library.filter((entry) => entry !== existing);

  const next = { ...existing };
  if (change.kind === "status") next.status = change.status;
  if (change.kind === "rating") next.rating = change.value ?? undefined;
  if (change.kind === "minutes") next.minutes = change.value ?? undefined;
  if (next.versions && "id" in change && typeof change.id === "string" && isField(change.kind)) {
    next.versions = { ...next.versions, [change.kind]: change.id };
  }
  return library.map((entry) => (entry === existing ? next : entry));
}

export function reconcileLibrary(
  server: LibraryEntry[],
  pending: LibraryOperation[],
  acknowledged: ReadonlySet<string>,
) {
  const queue = pending.filter(({ id }) => !acknowledged.has(id));
  return { library: queue.reduce(applyOperation, server), queue };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isStatus(value: unknown): value is LibraryStatus {
  return typeof value === "string" && VALID_STATUSES.includes(value);
}

function isInteger(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= min && value <= max;
}

export const MAX_OPERATIONS = 25;

export function parseOperations(input: unknown): LibraryOperation[] | null {
  if (!Array.isArray(input) || input.length === 0 || input.length > MAX_OPERATIONS) return null;

  const operations: LibraryOperation[] = [];
  const ids = new Set<string>();
  for (const item of input) {
    if (!isRecord(item)) return null;
    const { id, slug, kind } = item;
    if (
      typeof id !== "string" ||
      !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(id) ||
      ids.has(id) ||
      typeof slug !== "string" || !/^[a-z0-9][a-z0-9-]{0,199}$/.test(slug)
    ) return null;
    ids.add(id);
    const token = item.expectedVersion;
    if (token !== undefined && (!isField(kind as LibraryChange["kind"]) || typeof token !== "string" ||
      !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(token))) return null;
    const revision = typeof token === "string" ? { expectedVersion: token } : {};

    if (kind === "add" || kind === "import") {
      const entry = item.entry;
      if (!isRecord(entry) || entry.slug !== slug || !isStatus(entry.status) ||
        !isInteger(entry.addedAt, 0, Number.MAX_SAFE_INTEGER) ||
        (entry.rating !== undefined && !isInteger(entry.rating, 1, 10)) ||
        (entry.minutes !== undefined && !isInteger(entry.minutes, 1, 2147483647))
      ) return null;
      operations.push({
        id, slug, kind,
        entry: { slug, status: entry.status, addedAt: entry.addedAt, rating: entry.rating, minutes: entry.minutes },
      });
    } else if (kind === "remove") {
      operations.push({ id, slug, kind });
    } else if (kind === "status" && isStatus(item.status)) {
      operations.push({ ...revision, id, slug, kind, status: item.status });
    } else if (
      (kind === "rating" && (item.value === null || isInteger(item.value, 1, 10))) ||
      (kind === "minutes" && (item.value === null || isInteger(item.value, 1, 2147483647)))
    ) {
      operations.push({ ...revision, id, slug, kind, value: item.value });
    } else {
      return null;
    }
  }
  return operations;
}
