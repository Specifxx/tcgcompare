import { test } from "node:test";
import assert from "node:assert/strict";
import {
  boxCount,
  boxOfCase,
  caseEvents,
  caseHolds,
  CASE_MIN_PCT,
  embedFor,
  emptySniperState,
  recentCaseGames,
  recordPosted,
  sniperKey,
  type SniperProduct,
  type SniperStore,
  type Tuple,
} from "@/lib/sniper";

const fx = { USD: 1, AUD: 1.5, CAD: 1.4, EUR: 0.9, GBP: 0.75, SGD: 1.3 };
const box: SniperProduct = { id: 1, slug: "bloomburrow-play-booster-display", name: "Bloomburrow - Play Booster Display", sealedType: "Booster Box", image: null, line: "mtg", marketCents: 15000 };
const collector: SniperProduct = { ...box, id: 2, slug: "bb-collector", name: "Bloomburrow - Collector Booster Display", marketCents: 30000 };
const kase: SniperProduct = { ...box, id: 3, slug: "bloomburrow-play-booster-display-case", name: "Bloomburrow - Play Booster Display Case", sealedType: "Case", marketCents: 85000 };
const etbCase: SniperProduct = { ...box, id: 4, slug: "x", name: "Bloomburrow - Bundle Case", sealedType: "Case", marketCents: 40000 };
const products = new Map([box, collector, kase, etbCase].map((p) => [p.id, p]));
const setOf = (id: number) => (products.has(id) ? 7 : undefined);
const boxesIn = (set: number) => (set === 7 ? [box, collector] : []);
const boxOf = (c: SniperProduct) => boxOfCase(c, setOf, boxesIn);
const us: SniperStore = { key: "shopus", name: "Shop US", base: "https://shop-us.example", market: "US" };
const us2: SniperStore = { key: "shopus2", name: "Box Shop", base: "https://box-us.example", market: "US" };
const stores = new Map([us, us2].map((s) => [s.key, s]));

test("the box count comes only from a stated number in the store's title or handle", () => {
  assert.equal(boxCount("Magic Bloomburrow Play Booster Box 36 Packs Sealed Case of 6"), 6);
  assert.equal(boxCount("bloomburrow-play-booster-box-sealed-case-of-6"), 6);
  assert.equal(boxCount("Surging Sparks Booster Box Sealed Case (6 Booster Boxes)"), 6);
  assert.equal(boxCount("Lorcana 4 Box Case"), 4);
  assert.equal(boxCount("12 Boxes - Sealed Case"), 12);
  assert.equal(boxCount("Bloomburrow Play Booster Display Case"), null); // no number: never a usual case size
  assert.equal(boxCount("36 packs"), null);
  assert.equal(boxCount("Case of 6 (4 Boxes)"), null); // two different counts: refused
  assert.equal(boxCount("case of 1"), null);
  assert.equal(boxCount(null), null);
});

test("a case pairs only with the same set's one box whose name is the case's without ' Case'", () => {
  assert.equal(boxOf(kase)?.id, box.id);
  assert.equal(boxOf(etbCase), null);
  assert.equal(boxOf(box), null);
});

const cur = (caseRef: string, caseCents: number, boxCents: number): Record<string, { o: Tuple[] }> => ({
  [kase.id]: { o: [["shopus", caseCents, 1, caseRef]] },
  [box.id]: { o: [["shopus2", boxCents, 1, "bb-box"], ["shopus", boxCents + 2000, 1, "bb-box"], ["shopus2", boxCents - 3000, 0, "sold-out"]] },
});

test("a case is a candidate when its per-box price is 5%+ under the cheapest in-stock single box", () => {
  const ev = caseEvents({ cur: cur("bb-case-of-6?variant=9", 78000, 14500), products, stores, fx, boxOf });
  assert.equal(ev.length, 1);
  const e = ev[0]!;
  assert.equal(e.kind, "case");
  if (e.kind !== "case") return;
  assert.equal(e.boxes, 6);
  assert.equal(e.boxCents, 14500); // the sold-out cheaper box is ignored
  assert.equal(e.boxStore.key, "shopus2");
  assert.equal(e.pct, 10);
  assert.equal(e.ref, "bb-case-of-6?variant=9");
  assert.equal(sniperKey(e), "case|mtg|3|US");
});

test("no count in the handle, too small a saving, or a per-box price outside the box's market band: no candidate", () => {
  assert.equal(caseEvents({ cur: cur("bb-sealed-case", 78000, 14500), products, stores, fx, boxOf }).length, 0);
  assert.equal(caseEvents({ cur: cur("bb-case-of-6", 84000, 14500), products, stores, fx, boxOf }).length, 0); // 3.4% less
  // a "case of 12" read for a 6-box case: 6,500 a box is under 60% of the box's market
  assert.equal(caseEvents({ cur: cur("bb-case-of-12", 78000, 14500), products, stores, fx, boxOf }).length, 0);
});

test("the live check needs the store's own title to state the same count and the live price to still beat the box", () => {
  const e = caseEvents({ cur: cur("bb-case-of-6", 78000, 14500), products, stores, fx, boxOf })[0]!;
  assert.equal(caseHolds(e, "Bloomburrow Play Booster Box Sealed Case of 6", 78000), true);
  assert.equal(caseHolds(e, "Bloomburrow Play Booster Sealed Case", 78000), false);
  assert.equal(caseHolds(e, "Bloomburrow Case (4 Boxes)", 78000), false);
  assert.equal(caseHolds(e, "Bloomburrow Case of 6", Math.ceil(14500 * (1 - CASE_MIN_PCT / 100) * 6) + 100), false);
});

test("one case post per game a day, and the embed says the count and the per-box saving", () => {
  const e = caseEvents({ cur: cur("bb-case-of-6", 78000, 14500), products, stores, fx, boxOf })[0]!;
  const now = Date.parse("2026-12-18T09:00:00Z");
  const state = recordPosted(emptySniperState(), [e], now);
  assert.deepEqual([...recentCaseGames(state, now + 3_600_000)], ["mtg"]);
  assert.equal(recentCaseGames(state, now + 25 * 3_600_000).size, 0);
  const em = embedFor(e, 78000, now, "https://tcgprices.app", "sniper-x");
  assert.match(em.title, /^Case beats the box: Bloomburrow/);
  assert.match(em.description, /6 boxes, so \*\*\$130\.00 a box\*\*/);
  assert.match(em.description, /\$145\.00 at Box Shop/);
  assert.match(em.description, /10% less a box/);
});
