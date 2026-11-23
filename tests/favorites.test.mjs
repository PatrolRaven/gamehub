import assert from "node:assert/strict";
import test from "node:test";
import { missingFavorites, parseFavoriteChange } from "../src/lib/favoritesModel.ts";

test("guest favorites import skips existing games and duplicate guest entries", () => {
  const guest = ["same", "new-game", "new-game"];
  assert.deepEqual(missingFavorites(guest, ["same"]), ["new-game"]);
  assert.deepEqual(guest, ["same", "new-game", "new-game"]);
});

test("favorite mutations are explicit and bulk imports are deduplicated", () => {
  assert.deepEqual(parseFavoriteChange({ slugs: ["first", "first", "second"], favorite: true }), {
    slugs: ["first", "second"], favorite: true,
  });
  assert.deepEqual(parseFavoriteChange({ slugs: ["first"], favorite: false }), {
    slugs: ["first"], favorite: false,
  });
  assert.equal(parseFavoriteChange({ slugs: ["first", "second"], favorite: false }), null);
  assert.equal(parseFavoriteChange({ slugs: ["first"] }), null);
});
