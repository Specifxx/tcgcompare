import { test } from "node:test";
import assert from "node:assert/strict";
import { priceRows, priceSummary } from "../src/lib/price-rows";
import { MAX_AGE_DAYS, shipDestinations, withMeasuredShipping } from "../src/lib/store-shipping";
import type { BorrowedShipping } from "../src/lib/borrowed-shipping";
import type { Offer } from "../src/lib/site-types";

const NOW = Date.parse("2026-12-21T00:00:00Z");
const o = (source: string, cents: number, extra: Partial<Offer> = {}): Offer => ({ source, market: "US", currency: "USD", cents, inStock: true, url: "", title: "", ...extra });

// Store "a": $20 to every address on carts of $30 and $150 (no free threshold). Store "b": $10 at $30, free from $100.
// Store "c": $8 to New York, $14 to San Francisco. Store "old": measured two months ago.
const snap: BorrowedShipping = {
  version: 1,
  generatedAt: "2026-12-21T00:00:00Z",
  addresses: { US: [{ id: "ny", label: "New York" }, { id: "sf", label: "San Francisco" }] },
  stores: {
    a: { market: "US", currency: "USD", measuredAt: "2026-12-14T00:00:00Z", points: [{ subtotalCents: 3000, rates: { ny: 2000, sf: 2000 } }, { subtotalCents: 15000, rates: { ny: 2000, sf: 2000 } }] },
    b: { market: "US", currency: "USD", measuredAt: "2026-12-14T00:00:00Z", points: [{ subtotalCents: 3000, rates: { ny: 1000, sf: 1000 } }, { subtotalCents: 10000, rates: { ny: 0, sf: 0 } }] },
    c: { market: "US", currency: "USD", measuredAt: "2026-12-14T00:00:00Z", points: [{ subtotalCents: 3000, rates: { ny: 800, sf: 1400 } }] },
    old: { market: "US", currency: "USD", measuredAt: "2026-10-01T00:00:00Z", points: [{ subtotalCents: 3000, rates: { ny: 500, sf: 500 } }] },
    au: { market: "AU", currency: "AUD", measuredAt: "2026-12-14T00:00:00Z", points: [{ subtotalCents: 3000, rates: { syd: 900 } }] },
  },
};

test("$95 + $20 shipping ranks behind $105 shipped free (the Reddit case)", () => {
  const offers = withMeasuredShipping([o("a", 9500), o("b", 10500)], snap, NOW);
  assert.equal(offers[0].shippingCents, 2000);
  assert.equal(offers[1].shippingCents, 0, "b's $100 cart was quoted free, and this box is over it");
  const r = priceRows(offers, "US");
  assert.deepEqual(r.inStock.map((x) => x.source), ["b", "a"]);
  assert.equal(r.cheapest?.source, "b");
  assert.equal(r.cheapestBasis, "delivered");
});

test("item-price ranking is kept as the visitor's choice", () => {
  const offers = withMeasuredShipping([o("a", 9500), o("b", 10500)], snap, NOW);
  const r = priceRows(offers, "US", "price");
  assert.deepEqual(r.inStock.map((x) => x.source), ["a", "b"]);
  assert.equal(r.cheapestBasis, "item");
});

test("a free-shipping threshold counts only when this one box reaches it", () => {
  const [under] = withMeasuredShipping([o("b", 6000)], snap, NOW);
  assert.equal(under.shippingCents, 0, "between the $30 (paid) and $100 (free) carts the figure is a range");
  assert.equal(under.shippingMaxCents, 1000);
  const [below] = withMeasuredShipping([o("b", 2000)], snap, NOW);
  assert.equal(below.shippingCents, undefined, "under the cheapest measured cart there is no figure: unknown, never free");
});

test("a range across addresses stays a range; ranking uses the cheapest address", () => {
  const [c] = withMeasuredShipping([o("c", 5000)], snap, NOW);
  assert.equal(c.shippingCents, 800);
  assert.equal(c.shippingMaxCents, 1400);
  assert.equal(c.shippingMeasuredAt, "2026-12-14");
});

test("never double-counted, never guessed", () => {
  const ebay = o("ebay", 9000, { shippingCents: 500 });
  const tcg = o("tcgplayer", 9000);
  const own = o("a", 9000, { shippingCents: 0 });
  const [e, t, a, x, old] = withMeasuredShipping([ebay, tcg, own, o("nobody", 9000), o("old", 9000)], snap, NOW);
  assert.equal(e, ebay, "an eBay listing keeps its own stated postage");
  assert.equal(t.shippingCents, undefined, "TCGplayer's shipping is per seller: unknown");
  assert.equal(a.shippingCents, 0, "a row that already carries postage is never re-priced");
  assert.equal(x.shippingCents, undefined, "a store nobody measured: unknown");
  assert.equal(old.shippingCents, undefined, `a measurement over ${MAX_AGE_DAYS} days old is not shown`);
  const [wrongMarket] = withMeasuredShipping([o("au", 9000)], snap, NOW);
  assert.equal(wrongMarket.shippingCents, undefined, "matched by market too");
});

test("unknown shipping is never the cheapest delivered, and stays out of the delivered low and median", () => {
  const offers = withMeasuredShipping([o("nobody", 5000), o("a", 9500), o("b", 10500), o("c", 9900)], snap, NOW);
  const r = priceRows(offers, "US");
  assert.equal(r.cheapest?.source, "b", "the $50 store with unknown shipping ranks after every known total");
  assert.equal(r.inStock[r.inStock.length - 1].source, "nobody");
  const s = priceSummary(r, "US");
  assert.equal(s?.basis, "delivered");
  assert.equal(s?.lowest, 10500);
  assert.equal(s?.median, 10700, "median of 105, 107 (99 + 8) and 115 on the same delivered basis");
  assert.equal(s?.count, 3);
  assert.equal(s?.unknown, 1);
  const item = priceSummary(priceRows(offers, "US", "price"), "US", "price");
  assert.equal(item?.basis, "item");
  assert.equal(item?.lowest, 5000);
  assert.equal(item?.median, 9700);
});

test("with no known shipping the summary is item price and the cheapest is not called delivered", () => {
  const r = priceRows([o("x", 5000), o("y", 6000)], "US");
  assert.equal(r.cheapestBasis, "item");
  assert.equal(priceSummary(r, "US")?.basis, "item");
  assert.equal(priceSummary(r, "US")?.median, null, "no median under 3 rows");
});

test("the gap to the median is on the same basis; eBay and Amazon never count", () => {
  const r = priceRows([o("s1", 8000, { shippingCents: 0 }), o("s2", 10000, { shippingCents: 0 }), o("s3", 10000, { shippingCents: 0 }), o("s4", 10500, { shippingCents: 0 }), o("ebay", 1000, { shippingCents: 0 })], "US");
  const s = priceSummary(r, "US");
  assert.equal(s?.lowest, 8000);
  assert.equal(s?.pctUnderMedian, 20);
  assert.equal(s?.count, 4);
});

test("destinations are the probe's own cities", () => {
  assert.deepEqual(shipDestinations(snap).US, ["New York", "San Francisco"]);
});
