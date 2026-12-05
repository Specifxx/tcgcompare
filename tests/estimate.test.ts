import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { estimateBelowLowest } from "../src/lib/estimate";

const o = (source: string, cents: number, extra: Record<string, unknown> = {}) => ({ source, market: "US", currency: "USD", cents, inStock: true, url: "", title: "", ...extra }) as never;

test("the estimate is 2.5% under the cheapest in-stock store price, rounded down to the cent", () => {
  assert.deepEqual(estimateBelowLowest([o("a", 10000), o("b", 13000)], "USD"), { cents: 9750, n: 2 });
  assert.deepEqual(estimateBelowLowest([o("a", 4100)], "USD"), { cents: 3997, n: 1 });
});

test("the estimate is always strictly below the lowest store price, and never above it", () => {
  for (const cents of [1, 2, 39, 40, 401, 9999, 10049, 123456]) {
    const e = estimateBelowLowest([o("a", cents), o("b", cents + 500)], "USD");
    if (e) assert.ok(e.cents < cents && e.cents > 0, `cents ${cents} -> ${e.cents}`);
  }
  assert.equal(estimateBelowLowest([o("a", 1)], "USD"), null);
});

test("eBay, TCGplayer, Amazon, out of stock, pre-orders and other currencies never count; no store in stock is no estimate", () => {
  const rows = [o("ebay", 100), o("tcgplayer", 100), o("amazon", 100), o("b", 100, { inStock: false }), o("c", 100, { preorder: true }), o("d", 100, { currency: "AUD" })];
  assert.equal(estimateBelowLowest(rows, "USD"), null);
  assert.deepEqual(estimateBelowLowest([...rows, o("a", 9000)], "USD"), { cents: 8775, n: 1 });
});

test("the estimate sits on the eBay search row only, labelled, never on the Amazon row", () => {
  const src = readFileSync("src/components/PriceTable.tsx", "utf8");
  const ebayRow = src.slice(src.indexOf("const ebaySearchRow"), src.indexOf("const tcgSearchRow"));
  assert.ok(ebayRow.includes("Estimate · not eBay&apos;s price") && ebayRow.includes("≈"));
  assert.equal((src.match(/data-estimate/g) ?? []).length, 1);
});

test("one store's two listings count once", () => {
  assert.deepEqual(estimateBelowLowest([o("a", 9000), o("a", 9500)], "USD"), { cents: 8775, n: 1 });
});
