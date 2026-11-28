import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { typicalStorePrice } from "../src/lib/estimate";

const o = (source: string, cents: number, extra: Record<string, unknown> = {}) => ({ source, market: "US", currency: "USD", cents, inStock: true, url: "", title: "", ...extra }) as never;

test("the estimate is the median of in-stock store prices in the market's currency, rounded, inside the stores' range", () => {
  assert.deepEqual(typicalStorePrice([o("a", 10049), o("b", 10049), o("c", 13000)], "USD"), { cents: 10049, n: 3 });
  assert.deepEqual(typicalStorePrice([o("a", 9000), o("b", 11000)], "USD"), { cents: 10000, n: 2 });
});

test("eBay, TCGplayer, Amazon, out of stock, pre-orders and other currencies never count; fewer than two stores is no estimate", () => {
  const rows = [o("a", 9000), o("ebay", 100), o("tcgplayer", 100), o("amazon", 100), o("b", 100, { inStock: false }), o("c", 100, { preorder: true }), o("d", 100, { currency: "AUD" })];
  assert.equal(typicalStorePrice(rows, "USD"), null);
});

test("the estimate sits on the eBay search row only, labelled, never on the Amazon row", () => {
  const src = readFileSync("src/components/PriceTable.tsx", "utf8");
  const ebayRow = src.slice(src.indexOf("const ebaySearchRow"), src.indexOf("const tcgSearchRow"));
  assert.ok(ebayRow.includes("Estimate · not eBay&apos;s price") && ebayRow.includes("≈"));
  assert.equal((src.match(/data-estimate/g) ?? []).length, 1);
});

test("one store's two listings count once, and cheap items never round above every store", () => {
  assert.equal(typicalStorePrice([o("a", 9000), o("a", 9500)], "USD"), null);
  assert.deepEqual(typicalStorePrice([o("a", 401), o("b", 402)], "USD"), { cents: 401, n: 2 });
  assert.deepEqual(typicalStorePrice([o("a", 9000), o("b", 9600), o("c", 9900)], "USD"), { cents: 9600, n: 3 });
});
