// Owner, 2026-12-02: premium users see every ad (no ad-free anywhere); a cheapest TCGplayer row gets the big BEST PRICE
// pill and the "Cheapest in" header matches it; a missing TCGplayer price carries the last one with its last-checked time.
// eBay holds no prices on this site (lib/no-ebay-prices.ts), so it can never be cheapest or best price.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { priceRows } from "../src/lib/price-rows";
import type { Offer } from "../src/lib/site-types";

const o = (source: string, cents: number, url = `https://${source}.example/p`): Offer => ({ source, market: "US", currency: "USD", cents, inStock: true, url, title: "" });

test("a cheapest TCGplayer row is the cheapest, and the header reads it; eBay never is", () => {
  // The DexCompare evidence: a marketplace row cheaper than every store still lost BEST PRICE to a store. Here the marketplace
  // row with real prices is TCGplayer; eBay holds no prices on this site (lib/no-ebay-prices.ts), so it can never be cheapest.
  const t = priceRows([o("store1", 17999), o("tcgplayer", 17888), o("ebay", 17000)], "US");
  assert.equal(t.cheapest?.source, "tcgplayer");
  assert.equal(t.cheapest?.cents, 17888);
  // A plain store cheapest stays the cheapest when no marketplace beats it.
  const s = priceRows([o("store1", 9000), o("tcgplayer", 9500), o("ebay", 8000)], "US");
  assert.equal(s.cheapest?.source, "store1");
  // Amazon is still never the cheapest: its price is a live cell in the table, not an offer.
  const a = priceRows([o("store1", 9000), o("amazon", 8000)], "US");
  assert.equal(a.cheapest?.source, "store1");
  // eBay alone never yields a cheapest row, even at a lower price: any eBay offer in the data is a bug, not a price.
  assert.equal(priceRows([o("ebay", 1000)], "US").cheapest, null);
});

test("the table marks a cheapest TCGplayer row BEST PRICE, and the Estimate row never is", () => {
  const table = fs.readFileSync("src/components/PriceTable.tsx", "utf8");
  assert.match(table, /o === cheapest && o\.source === "tcgplayer"/);
  assert.match(table, /data-best-price/);
  assert.match(table, /Best price/);
  assert.match(table, /const \{ inStock, refs, outOfStock, display, pinned, cheapest \} = priceRows\(offers, market\);/);
  // The Estimate is our median of store prices, labelled, never a price and never the best price.
  const est = fs.readFileSync("src/lib/estimate.ts", "utf8");
  assert.match(est, /never a sort, the\n\/\/ best price/);
});

test("a missing TCGplayer price carries the last one, with when it was last verified", () => {
  const imp = fs.readFileSync("scripts/import-all.ts", "utf8");
  assert.match(imp, /const prevTcg = prevPrices\.byId\[p\.id\]\?\.offers\.find\(\(o\) => o\.source === "tcgplayer"\);/);
  assert.match(imp, /const lastVerified = prevTcg\?\.checkedAt \?\? prevMeta\?\.updatedAt;/);
  assert.match(imp, /offers\.push\(\{ \.\.\.prevTcg, checkedAt: lastVerified \}\);/);
  assert.match(imp, /STORE_CARRY_H \* 3_600_000/, "same 72h window as a failed store's carry");
  const types = fs.readFileSync("src/lib/site-types.ts", "utf8");
  assert.match(types, /checkedAt\?: string;/);
  const table = fs.readFileSync("src/components/PriceTable.tsx", "utf8");
  assert.match(table, /o\.checkedAt && <span className="mr-1 whitespace-nowrap">Checked <LiveAgo iso=\{o\.checkedAt\}/);
});

test("premium members see every ad: no ad-free machinery is left anywhere", () => {
  const layout = fs.readFileSync("src/app/layout.tsx", "utf8");
  assert.doesNotMatch(layout, /ADFREE_BOOT_SCRIPT|AdFreeSync|data-adfree/);
  assert.doesNotMatch(fs.readFileSync("src/app/globals.css", "utf8"), /data-adfree/);
  assert.doesNotMatch(fs.readFileSync("src/lib/premium-member.ts", "utf8"), /ADFREE_BOOT_SCRIPT|data-adfree/);
  assert.equal(fs.existsSync("src/components/premium/AdFreeSync.tsx"), false);
  assert.doesNotMatch(fs.readFileSync("src/components/AdDock.tsx", "utf8"), /data-adfree/);
  assert.doesNotMatch(fs.readFileSync("src/components/GutterAds.tsx", "utf8"), /data-adfree/);
  // /premium is not an ad-free page: Premium promises no ad-free, and members see every ad.
  assert.doesNotMatch(fs.readFileSync("src/lib/ad-free-paths.ts", "utf8"), /"\/premium"/);
  assert.match(fs.readFileSync("src/app/premium/page.tsx", "utf8"), /Remove ads: Premium members see the same ads as everyone else/);
  // The eBay Estimate ad row and the TCGplayer row are not gated on premium status.
  assert.doesNotMatch(fs.readFileSync("src/components/PriceTable.tsx", "utf8"), /usePremium|isPremium|data-adfree/);
});

test("positioning: the pinned rows lead the card page, and the quick view draws them larger", () => {
  // Owner, 2026-12-02: affiliate rows sit at the point of decision, never demoted below the stores. The card page no longer
  // puts eBay, TCGplayer and Amazon in a block under the stores; the quick view draws the pinned rows larger.
  const page = fs.readFileSync("src/app/card/[slug]/page.tsx", "utf8");
  assert.doesNotMatch(page, /marketplacesBelow/);
  const table = fs.readFileSync("src/components/PriceTable.tsx", "utf8");
  assert.doesNotMatch(table, /marketplacesBelow|data-marketplaces/);
  assert.match(table, /eBay, TCGplayer and Amazon are never demoted below the stores/);
  assert.match(table, /className=\{page === "quickview" \? "card overflow-hidden qv-table" : "card overflow-hidden"\}/);
  assert.match(table, /data-pinned=\{pinned\.includes\(o\) \|\| undefined\}/);
  const css = fs.readFileSync("src/app/globals.css", "utf8");
  assert.match(css, /\.qv-table tr\[data-pinned\] td:nth-child\(3\)/);
  assert.match(css, /min-height: 3rem;/);
  assert.match(css, /padding: 0\.625rem 1\.25rem;/);
  // The quick view's eBay + TCGplayer ad pair is bigger: larger tiles, a larger price, a larger brand word.
  const ads = fs.readFileSync("src/components/CardAds.tsx", "utf8");
  assert.match(ads, /w-\[72px\]/);
  assert.match(ads, /text-xs font-black/);
  assert.match(ads, /<EbayWord className="text-lg" \/>/);
  assert.match(ads, /<TcgWord className="text-sm" \/>/);
  // No display ads anywhere: affiliate positioning only (owner, 2026-11-26).
  assert.doesNotMatch(ads, /Mediavine|AdSense/);
});
