// Open virtual packs on a set page (lib/virtual-pack.ts): only sets with a published pull rate, whole or not at all, asked for late.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { hasVirtualPack, virtualPack, type PackFile } from "../src/lib/virtual-pack";
import { applied, deal, packValue, rng } from "../src/components/rip/kit";

const file = (): PackFile => ({
  m: {
    slug: "a-set", game: "Lorcana", set: "A Set", source: { kind: "community", label: "a count of 100 packs" },
    pools: { common: { rarity: ["Common"], printing: "Normal" }, rare: { rarity: ["Rare"], printing: "Cold Foil" } },
    slots: [{ label: "Common", picks: [{ pool: "common", w: 1 }] }, { label: "Rare slot", picks: [{ pool: "common", w: 0.75 }, { pool: "rare", w: 0.25 }] }],
  },
  d: { checked: "2026-12-31", box: { id: 9, packs: 24, cheapest: null, market: 9900 }, pools: { common: [[1, "One", "1/2", 10]], rare: [[2, "Two", "2/2", 1000]] } },
});
const brand = { back: ["X"], site: "x.com" };

test("a pack keeps its published rates, names whose they are and deals whole packs", () => {
  const v = virtualPack(file(), brand, "x")!;
  assert.equal(v.src.id, "x:a-set");
  assert.match(v.rates, /count of 100 packs \(an estimate, not official\)/);
  assert.deepEqual(v.ids, { box: 9 });
  assert.equal(v.src.products[0].price, 9900);
  assert.equal(deal(v.src, v.src.slots, rng(3)).length, 2);
  assert.ok(Math.abs(packValue(v.src, applied(v.src, null).slots, 100) - 250) < 1e-6);
});

test("a pack with a missing card list, or rates that don't add up, is not opened at all", () => {
  const noCards = file(); noCards.d.pools.rare = [];
  const off = file(); off.m.slots[1].picks[1].w = 0.5;
  for (const f of [null, noCards, off, {} as PackFile]) assert.equal(virtualPack(f, brand, "x"), null);
  assert.equal(hasVirtualPack(-1), false);
});

test("the set page never carries the cards, and a failed read is never kept", () => {
  assert.match(readFileSync("src/components/OpenPacks.tsx", "utf8"), /IntersectionObserver/);
  assert.match(readFileSync("src/app/sets/[slug]/page.tsx", "utf8"), /hasVirtualPack\(s\.id\) && <OpenPacks/);
  assert.match(readFileSync("src/app/api/opener/[set]/route.ts", "utf8"), /status: 502, headers: \{ "Cache-Control": "no-store" \}/);
});
