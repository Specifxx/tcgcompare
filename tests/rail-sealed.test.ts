import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("the TCGplayer side rails show sealed products only, most popular first (owner, 2026-12-08)", async () => {
  const { sealedRailAds } = await import("@/lib/card-ads");
  const { products } = await import("@/lib/data");
  const byId = new Map(products().map((p) => [p.id, p]));
  const { tcgplayer, ebay } = sealedRailAds(14);
  assert.deepEqual(ebay, {}, "TCGplayer only");
  assert.ok(tcgplayer.length <= 14);
  for (const t of tcgplayer) {
    assert.equal(byId.get(t.id)?.kind, "sealed", `${t.name} is sealed`);
    assert.ok(t.image && t.cents >= 100, `${t.name} has a photo and a TCGplayer price`);
  }
  assert.equal(new Set(tcgplayer.map((t) => t.id)).size, tcgplayer.length, "no product twice");
  const s = readFileSync("src/lib/card-ads.ts", "utf8");
  assert.match(s, /rankItems\(\s*rows\(\)\.filter\(\(r\) => r\.p\.kind === "sealed"/, "ranked by demand (lib/home-rank.ts)");
  assert.match(s, /\{ explore: false \}/, "plain popularity, no exploration slot");
});

test("both rails start with the most popular: dealt alternately, five a side", async () => {
  const { splitSides } = await import("@/components/GutterAds");
  assert.deepEqual(splitSides([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]), { left: [1, 3, 5, 7, 9], right: [2, 4, 6, 8, 10] });
  assert.deepEqual(splitSides([1, 2, 3]), { left: [1, 3], right: [2] });
});

test("strict popularity: views and buy clicks only, the value order breaks ties (owner, 2026-12-08)", () => {
  const s = readFileSync("src/lib/card-ads.ts", "utf8");
  assert.match(s, /views \+ clicks \* CLICK_WEIGHT/);
  assert.match(s, /\.sort\(\(a, b\) => b\.p - a\.p\)/);
});
