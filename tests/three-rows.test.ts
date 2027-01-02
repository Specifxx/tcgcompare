// Owner, 2027-01-02: "EVEN IF THERE ISNT A PRICE - THE TOP THREE ROWS SHOULD BE 1. TCGPLAYER, 2. EBAY, 3. AMAZON - AND IF THERE IS NO PRICE JUST MAKE THE
// BUTTON SAY "CHECK ON XXX""; "ALL OTHER VIEW DEALS SHOULD BE GREY - BUT THE EBAY AND TCG PLAYER AND AMAZON ONES ARE GREEN".
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DEAL_LABEL, buyButtonClass, checkButtonLabel } from "../src/lib/buy-button";

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const table = read("src/components/PriceTable.tsx");

test("one set of words and two colours for every buy button", () => {
  assert.equal(DEAL_LABEL, "View deal");
  assert.deepEqual(["tcgplayer", "ebay", "amazon"].map((s) => [buyButtonClass(s), checkButtonLabel(s)]), [
    ["btn-buy", "Check on TCGplayer"],
    ["btn-buy", "Check on eBay"],
    ["btn-buy", "Check on Amazon"],
  ]);
  assert.equal(buyButtonClass("some-store"), "btn-store");
  const css = read("src/app/globals.css");
  assert.match(css, /\.btn-buy \{\s*@apply btn border border-transparent bg-\[#15803d\] text-\[#ffffff\]/);
  assert.match(css, /\.btn-store \{\s*@apply btn border border-transparent bg-ink\/15 text-ink/);
  assert.match(table, /buyButtonClass\(o\.source\)/);
});

test("a table with no store price still opens with TCGplayer, eBay and Amazon", () => {
  assert.match(table, /<tbody>\{tcgSearchRow\}\{ebaySearchRow\}\{amazonRow\}<\/tbody>/);
  assert.match(table, /const amazonRow = amazonUrl \? \(/, "the Amazon row needs no price");
  assert.match(table, /amazonLive \? DEAL_LABEL : checkButtonLabel\("amazon"\)/);
  assert.match(table, /checkButtonLabel\("ebay"\)/);
  assert.match(table, /checkButtonLabel\("tcgplayer"\)/);
});

test("eBay's block never goes empty: tagged searches with no price and no eBay call", () => {
  const ads = read("src/components/CardAds.tsx");
  const block = ads.slice(ads.indexOf("data-ebay-searches"), ads.indexOf('aria-label="Ad: listings on eBay"'));
  assert.match(block, /checkButtonLabel\("ebay"\)/);
  assert.match(block, /ebaySearchUrl\(t\.name, searchMarket\)/);
  assert.doesNotMatch(block, /price\(|money\(|tcgAdPrice/);
});

test("no old button words or brand-coloured buy buttons are left", () => {
  for (const f of ["PriceTable", "CardAds", "GutterAds", "EbayCallout", "SealedQuickBuy", "TitleAds"])
    assert.doesNotMatch(read(`src/components/${f}.tsx`), />\s*(Buy on|View on|Buy now|Check eBay|Check TCGplayer)|bg-\[#(0064d2|1f6fe5)\]/, f);
});
