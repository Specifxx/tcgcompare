import { test } from "node:test";
import assert from "node:assert/strict";
import { priceRows } from "../src/lib/price-rows";
import type { Offer } from "../src/lib/site-types";

const o = (source: string, market: Offer["market"], cents: number, inStock = true): Offer => ({ source, market, currency: market === "US" ? "USD" : "AUD", cents, inStock, url: "", title: "" });

test("in-stock rows first, cheapest item price first, and that row is the cheapest", () => {
  const r = priceRows([o("a", "US", 900, false), o("b", "US", 1500), o("ebay", "US", 1200), o("c", "AU", 100)], "US");
  assert.deepEqual(r.inStock.map((x) => x.source), ["ebay", "b"]);
  assert.deepEqual(r.outOfStock.map((x) => x.source), ["a"]);
  assert.equal(r.cheapest?.source, "b", "eBay is never the cheapest (owner rule; TCG Prices, 2026-11-14)");
  assert.deepEqual(r.refs, []);
});

test("outside the US, TCGplayer US is the reference, never the cheapest; a US eBay listing is not (US sellers only, 2026-12-09)", () => {
  const r = priceRows([o("tcgplayer", "US", 50), o("ebay", "US", 40), o("x", "US", 10), o("au1", "AU", 3000, false)], "AU");
  assert.equal(r.cheapest, null);
  assert.deepEqual(r.refs.map((x) => x.source), ["tcgplayer"]);
  assert.deepEqual(r.outOfStock.map((x) => x.source), ["au1"]);
});

test("paidAlternative: eBay or TCGplayer within 50% when a store is cheapest, with how much more it is", () => {
  const r = priceRows([o("store1", "US", 1000), o("store2", "US", 1050), o("tcgplayer", "US", 1080), o("ebay", "US", 1100)], "US");
  assert.equal(r.cheapest?.source, "store1");
  assert.equal(r.paidAlternative?.offer.source, "tcgplayer");
  assert.equal(r.paidAlternative?.pctMore, 8);
  assert.equal(priceRows([o("store1", "US", 1000), o("tcgplayer", "US", 1501)], "US").paidAlternative, null, "past the band");
  assert.equal(priceRows([o("tcgplayer", "US", 900), o("store1", "US", 1000)], "US").paidAlternative, null, "the cheapest already pays");
  assert.equal(priceRows([o("ebay", "US", 900), o("store1", "US", 1000)], "US").paidAlternative, null, "never an alternative cheaper than the cheapest");
  assert.equal(priceRows([o("tcgplayer", "US", 1000), o("au1", "AU", 1000)], "AU").paidAlternative, null, "a US reference is never a local alternative");
});

test("delivered total decides the order and the cheapest, not the item price (mobile fixes 2026-12-02, DexCompare BUG-05)", () => {
  const os = (source: string, cents: number, shippingCents: number | null): Offer => ({ source, market: "US", currency: "USD", cents, shippingCents, inStock: true, url: "", title: "" });
  // A cheaper item with $5 postage loses to a dearer item with free postage.
  const r = priceRows([os("a", 900, 500), os("b", 1000, 0)], "US");
  assert.deepEqual(r.inStock.map((x) => x.source), ["b", "a"]);
  assert.equal(r.cheapest?.source, "b");
  // A row whose postage is unknown ranks after every known-total row, in item-price order.
  const u = priceRows([os("a", 900, null), os("b", 1000, 0), os("c", 950, null)], "US");
  assert.deepEqual(u.inStock.map((x) => x.source), ["b", "a", "c"]);
  assert.equal(u.cheapest?.source, "b");
});

test("TCGplayer can be the cheapest by delivered total (mobile fixes 2026-12-02; eBay stays excluded, this site carries no eBay prices)", () => {
  const r = priceRows([o("tcgplayer", "US", 900), o("store1", "US", 1000)], "US");
  assert.equal(r.cheapest?.source, "tcgplayer");
  assert.equal(r.paidAlternative, null, "the cheapest already pays");
});

test("display: TCGplayer first, then eBay (local rows, else the US references), the rest by price, cheapest unchanged (owner, 2026-11-06)", () => {
  const us = priceRows([o("store1", "US", 1000), o("tcgplayer", "US", 1100), o("store2", "US", 1050), o("ebay", "US", 1300), o("store3", "US", 900, false)], "US");
  assert.deepEqual(us.display.map((x) => x.source), ["tcgplayer", "ebay", "store1", "store2", "store3"]);
  assert.deepEqual(us.pinned.map((x) => x.source), ["tcgplayer", "ebay"]);
  assert.deepEqual(priceRows([o("ebay", "US", 1000), o("tcgplayer", "US", 1100)], "US").pinned.map((x) => x.source), ["tcgplayer", "ebay"], "eBay cheaper");
  assert.deepEqual(priceRows([o("ebay", "US", 1100), o("tcgplayer", "US", 1100)], "US").pinned.map((x) => x.source), ["tcgplayer", "ebay"], "a tie: TCGplayer still first");
  assert.equal(us.cheapest?.source, "store1");
  const au = priceRows([o("au1", "AU", 3000), o("tcgplayer", "US", 50), o("ebay", "US", 40)], "AU");
  assert.deepEqual(au.display.map((x) => x.source), ["tcgplayer", "au1"]);
  assert.equal(au.cheapest?.source, "au1");
  const none = priceRows([o("store1", "US", 1000)], "US");
  assert.deepEqual(none.pinned, []);
});

const staleTcg = (cents: number): Offer => ({ source: "tcgplayer", market: "US", currency: "USD", cents, inStock: false, stale: true, checkedAt: "2026-11-27T10:00:00.000Z", url: "", title: "" });

test("stale TCGplayer rows: kept with their last price, never the best price, first like every TCGplayer row (owner, 2027-01-02)", () => {
  const r = priceRows([o("store1", "US", 1000), staleTcg(600), o("store2", "US", 900, false)], "US");
  assert.deepEqual(r.stale.map((x) => x.source), ["tcgplayer"]);
  assert.deepEqual(r.inStock.map((x) => x.source), ["store1"]);
  assert.deepEqual(r.outOfStock.map((x) => x.source), ["store2"], "a stale row is not an out-of-stock row");
  assert.equal(r.cheapest?.source, "store1", "a stale TCGplayer row at half the store price is never the cheapest");
  assert.equal(r.paidAlternative, null, "a stale row is never the paid alternative");
  assert.deepEqual(r.display.map((x) => x.source), ["tcgplayer", "store1", "store2"]);
});

test("stale rows are the only TCGplayer rows: the table still has them, with no live row", () => {
  const r = priceRows([staleTcg(1200)], "US");
  assert.deepEqual(r.display.map((x) => x.source), ["tcgplayer"]);
  assert.equal(r.cheapest, null);
});

test("a stale US TCGplayer row is still the reference outside the US, shown exactly once", () => {
  const r = priceRows([o("store1", "AU", 1000), staleTcg(500)], "AU");
  assert.deepEqual(r.refs.map((x) => x.source), ["tcgplayer"], "the stale US row keeps its reference spot");
  assert.deepEqual(r.display.filter((x) => x.source === "tcgplayer").length, 1, "the stale row shows exactly once");
  assert.equal(r.cheapest?.source, "store1", "a stale row is never the cheapest");
});
