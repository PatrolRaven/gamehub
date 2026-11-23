import assert from "node:assert/strict";
import test from "node:test";
import {
  accountScope,
  applyOperation,
  guestImports,
  matchesAccount,
  parseOperations,
  reconcileLibrary,
} from "../src/lib/libraryModel.ts";

const entry = (slug, status = "want") => ({ slug, status, addedAt: 123 });
const id = (n) => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");

test("guest and account profiles are distinct and the request must match the session", () => {
  const profiles = new Map([
    [accountScope(null), [entry("guest-game")]],
    [accountScope("alice"), [entry("alice-game")]],
    [accountScope("bob"), []],
  ]);
  assert.deepEqual(profiles.get(accountScope("bob")), []);
  assert.equal(profiles.get(accountScope(null))[0].slug, "guest-game");
  assert.equal(profiles.get(accountScope("alice"))[0].slug, "alice-game");
  assert.equal(matchesAccount("alice", "bob"), false);
  assert.equal(matchesAccount("alice", null), false);
  assert.equal(matchesAccount("alice", "alice"), true);
});

test("explicit guest import copies missing entries and never overwrites an account entry", () => {
  const guest = [entry("same"), { ...entry("new"), rating: 8, minutes: 45 }];
  const account = [entry("same", "completed")];
  const changes = guestImports(guest, account);
  assert.deepEqual(changes.map(({ slug }) => slug), ["new"]);
  assert.deepEqual(changes.reduce(applyOperation, account), [account[0], guest[1]]);
  assert.equal(guest.length, 2);
  assert.deepEqual(changes.reduce(applyOperation, [entry("new", "playing")]), [
    entry("new", "playing"),
  ]);
});

test("a pending removal masks a stale download and a later patch cannot recreate a missing entry", () => {
  const server = [entry("removed")];
  const remove = { id: id(1), kind: "remove", slug: "removed" };
  assert.deepEqual(reconcileLibrary(server, [remove], new Set()).library, []);
  const edit = { id: id(2), kind: "rating", slug: "removed", value: 8 };
  assert.deepEqual(reconcileLibrary([], [remove, edit], new Set([remove.id])), {
    queue: [edit], library: [],
  });
});

test("lost acknowledgments preserve the same operation IDs and only acknowledged IDs leave the queue", () => {
  const add = { id: id(1), kind: "add", slug: "game", entry: entry("game") };
  const later = { id: id(2), kind: "status", slug: "game", status: "playing" };
  const afterLostResponse = reconcileLibrary([], [add, later], new Set());
  assert.deepEqual(parseOperations(JSON.parse(JSON.stringify(afterLostResponse.queue))), [add, later].map((op) =>
    op.kind === "add" ? { ...op, entry: { ...op.entry, rating: undefined, minutes: undefined } } : op,
  ));
  const afterRetry = reconcileLibrary([entry("game")], afterLostResponse.queue, new Set([add.id]));
  assert.deepEqual(afterRetry, { library: [entry("game", "playing")], queue: [later] });
  assert.equal(parseOperations([add, add]), null);
});
