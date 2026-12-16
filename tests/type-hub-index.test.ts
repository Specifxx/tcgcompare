import test from "node:test";
import assert from "node:assert/strict";
import { typeHubIndexable, GAME_TYPE_MIN } from "../src/lib/game-hubs";

test("a thin type hub is not indexable", () => {
  assert.equal(typeHubIndexable("fw", GAME_TYPE_MIN - 1), false);
  assert.equal(typeHubIndexable("fw", GAME_TYPE_MIN), true);
});

// Held out 2026-11-30 while YGO Compare served them; back in since YGO Compare merged here (owner, 2026-12-09).
test("Yu-Gi-Oh! type hubs are indexable again once YGO Compare merged here", () => {
  assert.equal(typeHubIndexable("ygo", 40), true);
});

// Held out 2026-12-13 (page scorecard 2026-12-07: /games/cardfight-vanguard/booster-box ranked position 39.8, no clicks).
test("Cardfight!! Vanguard type hubs stay out of Google; Fusion World's stay in", () => {
  assert.equal(typeHubIndexable("cfv", 40), false);
  assert.equal(typeHubIndexable("fw", 40), true);
});

// Held out 2026-12-16 (page scorecard 2026-12-14: /sealed/tin ranked 30.9, no clicks).
test("the cross-game tin hub stays out of Google; booster boxes stay in", async () => {
  const { sealedHubIndexable } = await import("../src/lib/hubs");
  assert.equal(sealedHubIndexable("tin"), false);
  assert.equal(sealedHubIndexable("booster-box"), true);
});
