import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chaseOf, setSealedPicks, SET_SEALED_MAX } from "@/lib/singles/set-sealed";
import type { Offer, Product } from "@/lib/site-types";

const prod = (id: number, sealedType: string | null, kind: Product["kind"] = "sealed"): Product => ({ id, slug: `p${id}`, name: `P${id}`, kind, setId: 24722, number: null, rarity: null, attrs: {}, sealedType, image: null, tcgUrl: "", printings: ["Normal"] });
const offer = (o: Partial<Offer> = {}): Offer => ({ source: "store", market: "US", currency: "USD", cents: 9999, inStock: true, url: "https://x.example/p", title: "", ...o });

const st = (best: Offer[], sellers = 5) => ({ best, sellers });

test("box first, then ETB, then bundle; only those kinds; at most three; in-stock only", () => {
  const list = [prod(1, "Tin"), prod(2, "Bundle"), prod(3, "Elite Trainer Box"), prod(4, "Elite Trainer Box"), prod(5, "Booster Box"), prod(6, "Booster Pack"), prod(7, "Booster Box", "card")];
  const stock: Record<number, Offer[]> = { 2: [offer()], 3: [offer()], 4: [offer({ inStock: false })], 5: [offer()], 6: [offer()], 7: [offer()] };
  const picks = setSealedPicks(list, (id) => st(stock[id] ?? []));
  assert.deepEqual(picks.map((p) => p.id), [5, 3, 2]);
  assert.ok(picks.length <= SET_SEALED_MAX);
});

test("a stale or pre-order row alone never counts as in stock", () => {
  const picks = setSealedPicks([prod(1, "Booster Box"), prod(2, "Elite Trainer Box")], (id) => st(id === 1 ? [offer({ stale: true })] : [offer({ preorder: true })]));
  assert.deepEqual(picks, []);
});

test("one of each kind before a second of any, most widely stocked first (the 30th Celebration case)", () => {
  // Pokémon Center ETB (worth more, 25 sellers), ETB (204), Costco two-pack bundle (1), Booster Bundle (173).
  const list = [prod(704144, "Elite Trainer Box"), prod(704143, "Elite Trainer Box"), prod(729930, "Bundle"), prod(704171, "Bundle")];
  const sellers: Record<number, number> = { 704144: 25, 704143: 204, 729930: 1, 704171: 173 };
  const picks = setSealedPicks(list, (id) => st([offer()], sellers[id]));
  assert.deepEqual(picks.map((p) => p.id), [704143, 704171, 704144]);
});

test("equal stock keeps the catalogue's order (by value)", () => {
  const picks = setSealedPicks([prod(8, "Elite Trainer Box"), prod(9, "Elite Trainer Box")], () => st([offer()]));
  assert.deepEqual(picks.map((p) => p.id), [8, 9]);
});

test("chase cards are the dearest priced cards, dearest first", () => {
  const cards = [{ v: 100 }, { v: null }, { v: 5000 }, { v: 0 }, { v: 300 }];
  assert.deepEqual(chaseOf(cards, (c) => c.v, 2), [{ v: 5000 }, { v: 300 }]);
});

test("the singles set page opens with the set's sealed, then the chase cards, then every card", () => {
  const src = readFileSync("src/app/singles/[game]/[set]/page.tsx", "utf8");
  const chase = src.indexOf("data-chase");
  const sealed = src.indexOf("<SealedQuickBuy");
  const every = src.indexOf("Every card");
  assert.ok(sealed > 0 && chase > sealed && every > chase);
  assert.match(src, /from="singles_set_sealed"/);
  assert.match(src, /sealedInSet\(set\.groupId\)/); // by TCGplayer group id, never by title
});

test("a singles card page offers its set's box under the prices (owner, 2026-12-17: TCGplayer earnings)", () => {
  const src = readFileSync("src/app/singles/[game]/[set]/[card]/page.tsx", "utf8");
  const prices = src.indexOf('id="prices"');
  const open = src.indexOf("data-open-set");
  assert.ok(prices > 0 && open > prices);
  assert.match(src, /from="singles_card_sealed"\s+paidFirst/);
  assert.match(src, /sealedInSet\(set\.groupId\)/); // by TCGplayer group id, never by title
  assert.match(src, /\.slice\(0, 2\)/);
});
