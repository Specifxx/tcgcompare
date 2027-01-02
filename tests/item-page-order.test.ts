import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// The item pages in the quick view's order (owner, 2026-12-30: "I want that structure for our item pages as well ... Right now we have
// the best price on the item page. I don't like that."). Left: photo and name, TCGplayer's listings. Right: eBay's, history, prices.
const PAGES = ["src/app/card/[slug]/page.tsx", "src/app/singles/[game]/[set]/[card]/page.tsx"];

test("photo and name, TCGplayer's listings, then eBay's, the price history and the price rows", () => {
  for (const f of PAGES) {
    const s = readFileSync(f, "utf8");
    let at = -1;
    for (const k of ['data-item="head"', "<QuickTcgAds page", 'className="pp-main"', "<QuickEbayAds page", "<PriceHistory", "<PriceTable"]) {
      const i = s.indexOf(k, at + 1);
      assert.ok(i > at, `${f}: ${k}`);
      at = i;
    }
  }
});

test("no best-price box, and a phone keeps the order in one column", () => {
  for (const f of PAGES) assert.doesNotMatch(readFileSync(f, "utf8"), /BestNow|JumpLinks/, f);
  const css = readFileSync("src/styles/shop.css", "utf8");
  for (let k = 1; k <= 10; k++) assert.ok(css.includes(`.pp-o${k} { order: ${k}; }`));
  assert.ok(css.includes(".pp-side > :empty { display: none; }"), "a block with nothing in it is not drawn");
  const s = readFileSync(PAGES[0], "utf8");
  for (const [k, what] of [[1, "head"], [2, "tcg"], [3, "ebay"], [5, "actions"]] as const) assert.match(s, new RegExp(`pp-o${k}[^"]*" data-item="${what}"`));
  assert.match(s, /id="history" className="pp-o4/);
  assert.match(s, /id="prices" className="pp-o6/);
});
