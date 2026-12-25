// Owner, 2026-12-25: a price stays in the currency the seller charges ("you can only buy it in USD and it ships to Australia. We should
// keep the USD there"), reversing the converted ad tiles of 2026-12-10. TCGplayer charges US$ (lib/ad-price.ts).
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { tcgAdPrice } from "../src/lib/ad-price";

test("TCGplayer's price is the same US$ figure for every visitor, named US$ outside the US", () => {
  assert.equal(tcgAdPrice(12345, "US"), "$123.45");
  assert.equal(tcgAdPrice(12345, "AU"), "US$123.45");
  assert.equal(tcgAdPrice(12345, "UK"), "US$123.45");
});

test("no ad says its prices are converted", () => {
  for (const f of readdirSync("src/components").filter((x) => /Ads?|Dock|Takeover|Bubble|Strip/.test(x) && x.endsWith(".tsx"))) {
    assert.doesNotMatch(readFileSync(`src/components/${f}`, "utf8"), /converted from US\$|≈ from US\$/, f);
  }
});
