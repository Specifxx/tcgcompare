import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { priceOf, products } from "../src/lib/data";
import { buildCollectionPrices, buildPriceApi, priceApiFrom, storeItems } from "../src/lib/price-api";
import type { Offer } from "../src/lib/site-types";

// The free price file (competitor scan, 2026-11-08): the alert feed's prices, absolute links, a file built at
// deploy, never a function.
test("prices.json carries each product's price per market, with absolute links and currencies", () => {
  const feed = { v: 1 as const, site: "x", generatedAt: "", deals: [], items: { a: { n: "Box", u: "/card/box", p: { US: 10000, AU: 15000 } } } };
  const api = priceApiFrom(feed, "https://example.com", "Example", new Date("2026-11-08T00:00:00Z"));
  assert.equal(api.products.length, 1);
  assert.deepEqual(api.products[0].prices.US, { cents: 10000, url: "https://example.com/card/box" });
  assert.equal(api.currency.US, "USD");
  assert.equal(api.currency.AU, "AUD");
  assert.match(api.licence, /visible link/);
  assert.equal(api.attribution.html, '<a href="https://example.com">Prices from Example</a>');
});

test("prices.json is a static file open to every origin", () => {
  const route = fs.readFileSync("src/app/prices.json/route.ts", "utf8");
  assert.match(route, /export const dynamic = "force-static";/);
  assert.match(route, /Access-Control-Allow-Origin/);
});

test("prices.json never hands on TCGplayer's, eBay's or Amazon's price: the cheapest store's stands in, or none", () => {
  const o = (source: string, cents: number, inStock = true): Offer => ({ source, market: "US", currency: "USD", cents, inStock, url: "", title: "" });
  const item = (cents: number) => ({ n: "Box", u: "/card/box", p: { US: cents } });
  const items = storeItems(
    { dearer: item(9000), alone: item(5000), launch: item(7000) },
    new Map([
      ["dearer", [o("tcgplayer", 9000), o("ebay", 8000), o("amazon", 8500), o("shop", 9900), o("shop-b", 9500), o("shop-c", 1000, false)]],
      ["alone", [o("tcgplayer", 5000)]],
    ]),
  );
  assert.deepEqual(items, { dearer: item(9500) }, "a product only TCGplayer sells, and a launch alert that is no product, are left out");
});

test("every price in the committed data's file is one some independent store asks", () => {
  const byId = new Map<string, Offer[]>(products().map((p) => [String(p.id), priceOf(p.id).offers]));
  const file = buildPriceApi().products;
  assert.ok(file.length > 0);
  const bad = file.flatMap((p) =>
    Object.entries(p.prices)
      .filter(([m, x]) => !(byId.get(p.id) ?? []).some((o) => o.market === m && o.inStock && o.cents === x.cents && !/^(tcgplayer|ebay|amazon|cardmarket)/i.test(o.source)))
      .map(([m]) => `${p.id} ${m}`),
  );
  assert.deepEqual(bad, []);
  // Our own collection page keeps the prices the product pages show, so it never holds fewer products.
  assert.ok(buildCollectionPrices().products.length >= file.length);
});

test("the collection's own price file is not open to other origins and nothing public points to it", () => {
  const route = fs.readFileSync("src/app/collection-prices.json/route.ts", "utf8");
  assert.match(route, /export const dynamic = "force-static";/);
  assert.doesNotMatch(route, /Access-Control-Allow-Origin/);
  for (const f of ["src/app/llms.txt/route.ts", "src/app/embed/page.tsx", "src/app/data/page.tsx"]) assert.doesNotMatch(fs.readFileSync(f, "utf8"), /collection-prices/);
});
