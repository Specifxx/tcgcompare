import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mixStores } from "../src/lib/suggest-panel";

// Owner, 2026-12-30: "Why are we sending triple the buy clicks to TCGPlayer than eBay can we fix that pls - get more eBay ads more attention".
const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const before = (s: string, a: string, b: string) => assert.ok(s.includes(a) && s.includes(b) && s.indexOf(a) < s.indexOf(b), `${a} comes before ${b}`);

test("every eBay tile in the quick view and on the product page has a solid View on eBay button", () => {
  assert.match(read("src/components/CardAds.tsx"), /bg-\[#0064d2\][\s\S]*View on eBay/);
});

test("eBay comes first in the home page's ads and in Suggested for you, and the two take turns", () => {
  const home = read("src/components/home/HomeAds.tsx");
  before(home, '<Front shop="ebay"', '<Front shop="tcg"');
  before(home, '{one("ebay")}', '{one("tcg")}');
  assert.deepEqual(mixStores([{ key: "t" }, { key: "t2" }], [{ key: "e" }]).map((x) => x.store), ["ebay", "tcgplayer", "tcgplayer"]);
});

test("TCGplayer's row no longer glows for half the visitors (tg1 ended)", () => {
  assert.match(read("src/lib/xp.ts"), /id: "tg1"[^\n]*end: "2026-12-30/);
});
