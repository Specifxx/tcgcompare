// The quick view's order (owner, 2026-12-28): eBay's live listings at the very top of the right column and TCGplayer's under the photo,
// then the price history, then the price rows. Which tiles each block draws, and that neither draws when it has none.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { quickEbayTiles, quickTcgTiles } from "@/components/CardAds";
import type { AdTile, CardAds } from "@/lib/card-ads";
import type { Market, Offer } from "@/lib/site-types";

const t = (id: number): AdTile => ({ id, slug: `s${id}`, name: `Product ${id}`, image: "x.jpg", cents: 1000, currency: "USD", url: "https://www.ebay.com/itm/1", ref: null });
const offer = (source: string, market: Market, cents: number, over: Partial<Offer> = {}): Offer => ({ source, market, currency: "USD", cents, inStock: true, url: "https://www.ebay.com/itm/9", ...over }) as Offer;
const product = (offers: Offer[]) => ({ id: 7, name: "This box", img: "me.jpg", offers });
const src = (f: string) => readFileSync(f, "utf8");

test("right column: eBay, then the history, then the rows; left column: the photo, then TCGplayer", () => {
  const qv = src("src/components/QuickView.tsx");
  const at = (s: string) => {
    assert.ok(qv.includes(s), s);
    return qv.indexOf(s);
  };
  assert.ok(at("<h2") < at("<QuickTcgAds "));
  assert.ok(at("<QuickTcgAds ") < at("<QuickEbayAds "));
  assert.ok(at("<QuickEbayAds ") < at("<Chart "));
  assert.ok(at("<Chart ") < at("<PriceTable "));
  assert.ok(at("<PriceTable ") < at("<AmazonAccessories "));
  // Phones and tablets: one list in the same order, by the order classes.
  assert.match(qv, /<QuickEbayAds [^\n]*order-2 /);
  assert.match(qv, /<QuickTcgAds [^\n]*order-1 /);
  assert.match(qv, /order-3 [^\n]*\n\s*<Chart /);
});

test("this product's own listing leads each block, then its set's, eight on eBay and five on TCGplayer at most", () => {
  const ads: CardAds = { ebay: { US: [1, 2, 3, 4, 5, 6, 7, 8, 9].map(t) }, tcgplayer: [11, 7, 12, 13, 14, 15].map(t) };
  const p = product([offer("ebay", "US", 5000), offer("tcgplayer", "US", 4800), offer("shop", "US", 100)]);
  const e = quickEbayTiles(p, ads, "US");
  assert.equal(e.tiles.length, 8);
  assert.deepEqual([e.tiles[0].id, e.tiles[0].cents, e.tiles[0].image], [7, 5000, "me.jpg"]);
  assert.equal(e.tiles.filter((x) => x.id === 7).length, 1, "never twice");
  assert.deepEqual(quickTcgTiles(p, ads).map((x) => x.id), [7, 11, 12, 13, 14]);
});

test("a market with no eBay listing takes eBay US's, and says so; nothing at all draws tagged searches (owner, 2027-01-02)", () => {
  const ads: CardAds = { ebay: { US: [t(1)] }, tcgplayer: [] };
  assert.deepEqual(quickEbayTiles(product([]), ads, "UK"), { tiles: [t(1)], market: "US" });
  assert.equal(quickEbayTiles(product([offer("ebay", "UK", 900, { currency: "GBP" })]), ads, "UK").market, "UK");
  assert.deepEqual(quickEbayTiles(product([offer("ebay", "US", 900, { inStock: false })]), undefined, "US").tiles, []);
  assert.deepEqual(quickTcgTiles(product([offer("tcgplayer", "US", 900, { stale: true } as Partial<Offer>)]), undefined), []);
  const c = src("src/components/CardAds.tsx");
  assert.match(c, /data-ebay-searches/);
  assert.match(c, /if \(!tiles\.length\) return null;/);
});

test("labelled Ad, tagged sponsored links under the old placements, never Amazon", () => {
  const c = src("src/components/CardAds.tsx");
  assert.match(c, /const REL = "sponsored nofollow noopener"/);
  assert.match(c, /const QUICK_TAG = "quickview-mini"/);
  for (const tag of ["-ebay-strip`", "-ebay-strip-all`", "-tcg-strip`", "-tcg-strip-all`"]) assert.ok(c.includes(tag), tag);
  assert.equal((c.match(/<a /g) ?? []).length, (c.match(/rel=\{REL\}/g) ?? []).length, "every link is rel sponsored");
  assert.ok(c.includes("Ad · live listings"));
  assert.doesNotMatch(c, /amazon/i);
});
