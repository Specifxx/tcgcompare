import test from "node:test";
import assert from "node:assert/strict";
import { typeHubIndexable, GAME_TYPE_MIN } from "../src/lib/game-hubs";

test("a thin type hub is not indexable", () => {
  assert.equal(typeHubIndexable("fw", GAME_TYPE_MIN - 1), false);
  assert.equal(typeHubIndexable("fw", GAME_TYPE_MIN), true);
});

test("Yu-Gi-Oh! type hubs are out of the index (page scorecard 2026-11-30)", () => {
  assert.equal(typeHubIndexable("ygo", 40), false);
});
