// "Is this a good price?" for one product (lib/good-price.ts, owner 2026-12-21): the figures come from stores only, every cheaper row
// is listed (paid rows first, never hidden stores), nothing is fetched or stored, and the top 200 are the only indexable pages.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cheaperRows, marketFacts, parsePrice, priceBands, topForChecker, GOOD_PRICE_TOP } from "../src/lib/good-price";
import type { Offer } from "../src/lib/site-types";

const o = (source: string, cents: number, extra: Partial<Offer> = {}): Offer => ({ source, market: "US", currency: "USD", cents, inStock: true, url: `https://${source}.example/p`, title: "Box", ...extra });

const OFFERS: Offer[] = [
  o("ebay", 9000),
  o("tcgplayer", 9500),
  o("amazon", 8000),
  o("a", 10000),
  o("a", 10500), // the same store twice: one store, its cheaper listing
  o("b", 11000),
  o("c", 12000),
  o("d", 8000, { inStock: false }),
  o("e", 7000, { preorder: true }),
  o("f", 9900, { market: "UK", currency: "GBP" }),
];

test("market figures count stores only, once each, in stock now, in the market's currency", () => {
  const f = marketFacts(OFFERS, "US", "USD");
  assert.equal(f.cheapestCents, 10000);
  assert.equal(f.cheapestSource, "a");
  assert.equal(f.inStockStores, 3);
  assert.equal(f.medianCents, 11000);
  assert.equal(f.listedStores, 5); // a, b, c, d (out of stock), e (pre-order)
  const uk = marketFacts(OFFERS, "UK", "GBP");
  assert.equal(uk.cheapestCents, 9900);
  assert.equal(uk.medianCents, null);
  assert.equal(marketFacts(OFFERS, "AU", "AUD").cheapestCents, null);
});

test("the bands are the verdict's own thresholds", () => {
  const b = priceBands(marketFacts(OFFERS, "US", "USD"))!;
  assert.equal(b.bestTo, 10100);
  assert.equal(b.fairUnder, 10670);
  assert.equal(b.typical, 11000);
  assert.equal(b.highOver, 11330);
  assert.equal(priceBands(marketFacts(OFFERS, "AU", "AUD")), null);
  const one = priceBands(marketFacts(OFFERS, "UK", "GBP"))!;
  assert.equal(one.fairUnder, null);
  assert.equal(one.highOver, one.bestTo);
  // A median within 3% of the cheapest leaves no fair band: best, then typical.
  const tight = priceBands(marketFacts([o("a", 16000), o("b", 16100), o("c", 16200)], "US", "USD"))!;
  assert.equal(tight.fairUnder, null);
  assert.equal(tight.typical, 16100);
});

test("every row under the typed price is listed: eBay and TCGplayer first, then every store cheapest first, never Amazon", () => {
  const rows = cheaperRows(OFFERS, "US", 11500);
  assert.deepEqual(rows.map((r) => r.source), ["ebay", "tcgplayer", "a", "b"]);
  assert.equal(rows.find((r) => r.source === "a")!.cents, 10000);
  assert.deepEqual(cheaperRows(OFFERS, "US", 8500).map((r) => r.source), []);
});

test("a typed price is read in either decimal style, and nonsense is no price", () => {
  assert.equal(parsePrice("$129.99"), 12999);
  assert.equal(parsePrice("129,99"), 12999);
  assert.equal(parsePrice("1,299"), 129900);
  assert.equal(parsePrice("A$ 1.299,50"), 129950);
  assert.equal(parsePrice("abc"), null);
  assert.equal(parsePrice("0"), null);
});

test("the top list keeps indexable products with two stores in stock, at most 200, in ranked order", () => {
  const many = Array.from({ length: 400 }, (_, i) => ({ slug: `p${i}`, inStockStores: i % 5 === 0 ? 1 : 3, indexable: i % 7 !== 0 }));
  const top = topForChecker(many);
  assert.equal(top.length, GOOD_PRICE_TOP);
  assert.ok(top.every((t) => t.indexable && t.inStockStores >= 2));
  assert.equal(top[0].slug, "p1");
});

test("the checker page is one CDN copy a day, fetches nothing, stores nothing, and is noindex outside the top 200", () => {
  const page = readFileSync(new URL("../src/app/tools/is-this-a-good-price/[slug]/page.tsx", import.meta.url), "utf8");
  assert.match(page, /export const dynamic = "force-dynamic";/);
  assert.match(page, /robotsFor\(goodPriceIndexable\(p\.slug\) \? "everyone" : "not-google"\)/, "held back from Google only, open to other engines");
  assert.match(page, /permanentRedirect\(GOOD_PRICE_PATH\)/, "a culled product's checker URL redirects, never 404s");
  const island = readFileSync(new URL("../src/components/GoodPriceChecker.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(island, /fetch\(|localStorage|sessionStorage/);
  assert.match(island, /track\("gp_check", \{ v: verdict\.verdict, m: market \}\)/, "the event carries no price");
  assert.match(island, /goHref\(o, productId, "goodprice"/, "every buy link is a tagged, tracked /go link");
  const sitemap = readFileSync(new URL("../src/app/sitemap.ts", import.meta.url), "utf8");
  assert.match(sitemap, /goodPriceSitemap\(\)\.map/);
});

test("the checker pages stay out of Google until TCG Prices earns impressions again (owner's card, 2026-12-21)", async () => {
  const { GOOD_PRICE_PAGES_IN_GOOGLE, goodPriceSitemap } = await import("../src/lib/good-price-list");
  assert.equal(GOOD_PRICE_PAGES_IN_GOOGLE, false);
  assert.deepEqual(goodPriceSitemap(), []);
});
