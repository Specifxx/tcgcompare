import test from "node:test";
import assert from "node:assert/strict";
import { typeHubIndexable, GAME_TYPE_MIN } from "../src/lib/game-hubs";

test("a thin type hub is not indexable", () => {
  assert.equal(typeHubIndexable("fw", GAME_TYPE_MIN - 1, "booster-box"), false);
  assert.equal(typeHubIndexable("fw", GAME_TYPE_MIN, "booster-box"), true);
});

// Held out 2026-11-30 while YGO Compare served them; back in since YGO Compare merged here (owner, 2026-12-09).
test("Yu-Gi-Oh! type hubs are indexable again once YGO Compare merged here", () => {
  assert.equal(typeHubIndexable("ygo", 40, "booster-box"), true);
});

// Held out 2026-12-13 (page scorecard 2026-12-07: /games/cardfight-vanguard/booster-box ranked position 39.8, no clicks).
test("Cardfight!! Vanguard type hubs stay out of Google; Fusion World's stay in", () => {
  assert.equal(typeHubIndexable("cfv", 40, "booster-box"), false);
  assert.equal(typeHubIndexable("fw", 40, "booster-box"), true);
});

// Held out 2026-12-16 (page scorecard 2026-12-14: /sealed/tin ranked 30.9, no clicks).
test("the cross-game tin hub stays out of Google; booster boxes stay in", async () => {
  const { sealedHubIndexable } = await import("../src/lib/hubs");
  assert.equal(sealedHubIndexable("tin"), false);
  assert.equal(sealedHubIndexable("booster-box"), true);
});

// Added 2026-12-26: about 540 products of these types had no list page.
test("the types without a page until 26 Dec have one, held back from Google where a sister ranks or the hub mixes games", async () => {
  const { sealedHubs, sealedHubListing, sealedHubIndexable, sealedHref } = await import("../src/lib/hubs");
  const { typeHubListing } = await import("../src/lib/game-hubs");
  const live = new Set(sealedHubs().map((h) => h.slug));
  for (const [type, slug] of [["Elite Trainer Box", "elite-trainer-box"], ["Bundle", "bundle"], ["Commander Deck", "commander-deck"], ["Blister Pack", "blister-pack"]] as const) {
    assert.ok(live.has(slug), slug);
    assert.equal(sealedHref(type), `/sealed/${slug}`);
    // Elite Trainer Boxes and bundles are in since 2027-01-01 (owner: "the whole suite").
    const open = slug === "elite-trainer-box" || slug === "bundle";
    assert.equal(sealedHubListing(slug), open ? "everyone" : "not-google", slug);
    assert.equal(sealedHubIndexable(slug), open, "and the sitemap agrees");
  }
  assert.equal(typeHubListing("pkm", 69, "elite-trainer-box"), "not-google");
  assert.equal(typeHubListing("mtg", 151, "commander-deck"), "not-google");
  assert.equal(typeHubListing("ygo", 14, "blister-pack"), "not-google", "Google is shown the box, pack and case lists only (lib/google-core.ts)");
  assert.equal(typeHubListing("ygo", 2, "bundle"), "nobody", "thin");
  assert.equal(typeHubListing("pkm", 40, "booster-box"), "not-google", "DexCompare's game");
});
