// No list calls a shop's price a deal while TCGplayer's own row, in the same price table, asks clearly less (2026-12-23, DECISIONS.md).
// The evening before, 27 of the 95 US rows on the Black Friday page were such deals.
import test from "node:test";
import assert from "node:assert/strict";
import { deals, priceOf, products, storeDealsIn, summaryOf, tcgplayerBeats } from "../src/lib/data";
import { saleDealRows } from "../src/lib/sale-deals-data";
import { dealRows } from "../src/lib/tools";

const tcgplayerRow = (id: number): number | null => summaryOf(id).best.find((o) => o.source === "tcgplayer" && o.inStock && o.currency === "USD")?.cents ?? null;

test("a US price is beaten once TCGplayer's own row asks over a twentieth less, and in no other country", () => {
  const p = products().find((x) => (tcgplayerRow(x.id) ?? 0) >= 2000);
  assert.ok(p, "TCGplayer has something of US$20 or more in stock");
  const row = tcgplayerRow(p.id)!;
  assert.equal(tcgplayerBeats(p.id, "US", row * 2), true);
  assert.equal(tcgplayerBeats(p.id, "US", row), false, "the same price");
  assert.equal(tcgplayerBeats(p.id, "US", Math.floor(row * 1.04)), false, "a few cents are no difference");
  assert.equal(tcgplayerBeats(p.id, "UK", row * 2), false, "it does not sell in pounds");
});

test("no list of deals holds a price TCGplayer beats", () => {
  const rows = [
    ...deals(400).map((d) => ({ list: "deals", id: d.p.id, market: d.offer.market as string, cents: d.offer.cents })),
    ...storeDealsIn("US", 400).map((d) => ({ list: "under the other stores", id: d.p.id, market: "US", cents: d.offer.cents })),
    ...dealRows().map((r) => ({ list: "Deal Finder", id: r.id, market: r.offerMarket as string, cents: r.cents })),
    ...saleDealRows("black-friday").map((r) => ({ list: "Black Friday", id: r.id, market: r.market as string, cents: r.priceCents })),
  ];
  assert.deepEqual(rows.filter((r) => r.market === "US" && (tcgplayerRow(r.id) ?? Infinity) < r.cents * 0.95), []);
});

test("a box left up as a pre-order never hides the shop that has it in hand", () => {
  for (const r of saleDealRows("black-friday").filter((x) => x.preorder)) {
    const inHand = priceOf(r.id).offers.filter((o) => o.market === r.market && o.currency === r.currency && o.inStock && !o.preorder && !["ebay", "amazon", "tcgplayer"].includes(o.source));
    assert.deepEqual(inHand.map((o) => o.source), [], r.key);
  }
});
