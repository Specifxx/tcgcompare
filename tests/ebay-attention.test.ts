import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dealPairs, ebayTurn, heldEbay } from "../src/lib/ebay-turn";
import type { Offer } from "../src/lib/site-types";
import { mixStores } from "../src/lib/suggest-panel";

// Owner, 2026-12-30: "Why are we sending triple the buy clicks to TCGPlayer than eBay can we fix that pls - get more eBay ads more attention".
const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const before = (s: string, a: string, b: string) => assert.ok(s.includes(a) && s.includes(b) && s.indexOf(a) < s.indexOf(b), `${a} comes before ${b}`);

test("every eBay tile in the quick view and on the product page has a solid View on eBay button", () => {
  assert.match(read("src/components/CardAds.tsx"), /bg-\[#0064d2\][\s\S]*View on eBay/);
});

test("TCGplayer comes first in the home page's ads and in Suggested for you, and the two take turns", () => {
  const home = read("src/components/home/HomeAds.tsx");
  before(home, '<Front shop="tcg"', '<Front shop="ebay"');
  before(home, '{one("tcg")}', '{one("ebay")}');
  assert.deepEqual(mixStores([{ key: "t" }, { key: "t2" }], [{ key: "e" }]).map((x) => x.store), ["tcgplayer", "ebay", "tcgplayer"]);
});

test("TCGplayer's row no longer glows for half the visitors (tg1 ended)", () => {
  assert.match(read("src/lib/xp.ts"), /id: "tg1"[^\n]*end: "2026-12-30/);
});

test("side rails: eBay on the left with a solid button, TCGplayer on the right; the strip under the title takes turns, TCGplayer first", () => {
  const rails = read("src/components/GutterAds.tsx");
  before(rails, 'side="left" shop="eBay"', 'side="right" shop="TCGplayer"');
  assert.match(rails, /"gutter-ebay"/);
  assert.match(rails, /View on eBay/);
  assert.match(rails, /Ad · \{shop\}/);
  const strip = read("src/components/TitleAds.tsx");
  assert.match(strip, /i % 2 === 1\s*\? \{ t, shop: "eBay"/);
  assert.match(strip, /`\$\{page\}-title-ebay`/);
  assert.match(read("src/components/ebay-turn-link.ts"), /goHref\(\{ url: held\?\.url \?\? ebaySearchUrl/, "tagged through /go either way");
});

test("an eBay price is shown only from our own held listing, in that eBay's money, under 26 hours old", () => {
  const now = Date.parse("2026-12-30T12:00:00Z");
  const row = (market: string, currency: string, cents: number, checkedAt: string | undefined, url = "https://www.ebay.com/itm/123456789012?var=1") =>
    ({ source: "ebay", market, currency, cents, url, inStock: true, checkedAt }) as unknown as Offer;
  const at = "2026-12-30T02:00:00Z";
  const held = heldEbay([row("US", "USD", 9000, at), row("US", "USD", 8500, at, "https://www.ebay.com/itm/some-box/222222222222"), row("UK", "USD", 7000, at), row("CA", "CAD", 7000, undefined)]);
  assert.deepEqual(Object.keys(held!), ["US"], "another currency than the eBay's own, or no read time: left out");
  assert.deepEqual(ebayTurn(held, "US", now), { url: "https://www.ebay.com/itm/222222222222", cents: 8500, currency: "USD" });
  assert.equal(ebayTurn(held, "UK", now), null, "no listing on their eBay: a search with no price");
  assert.equal(ebayTurn(held, "US", now + 20 * 3600_000), null, "too old");
  assert.equal(heldEbay([]), undefined);
  const tiles = [{ id: 1 }, { id: 2, eb: held }, { id: 3, eb: held }, { id: 4 }, { id: 5 }];
  assert.deepEqual(dealPairs(tiles, "US", now).map((t) => t.id), [1, 2, 4, 3, 5], "eBay takes the one of a pair it has a listing for");
});
