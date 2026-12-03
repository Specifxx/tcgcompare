// Mobile bug fixes, 2026-12-02 (DexCompare BUG-01 to BUG-08, adapted to TCG Prices): source guards so the fixes cannot silently regress.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("BUG-01: goHref never emits a checkout flag; buy links go to the store product page", () => {
  const aff = read("src/lib/affiliate.ts");
  const fn = aff.slice(aff.indexOf("export function goHref"));
  assert.doesNotMatch(fn, /q\.set\("c", "1"\)/);
  assert.match(fn, /No checkout flag here/);
});

test("BUG-02 (owner, 2026-12-02: marketplaces on top again): the quick view keeps marketplaces first, and the cheapest row gets a Best price badge", () => {
  const qv = read("src/components/QuickView.tsx");
  assert.doesNotMatch(qv, /marketplacesBelow/);
  const table = read("src/components/PriceTable.tsx");
  assert.match(table, /best-pill/);
  assert.match(table, /o === cheapest/);
  assert.doesNotMatch(table, /className="btn-amazon /);
});

test("BUG-03: the search input is 16px on every size, so iOS Safari does not zoom or clip the entered text", () => {
  const sb = read("src/components/SearchBox.tsx");
  // Both non-big input variants (the header size and the default size) are text-base now.
  assert.match(sb, /h-11 pl-9 pr-3 text-base/);
  assert.match(sb, /py-2\.5 pl-9 pr-3 text-base/);
  assert.doesNotMatch(sb, /pl-9 pr-3 text-sm/);
});

test("BUG-05: the table shows the delivered total as the main price and sorts by it", () => {
  const table = read("src/components/PriceTable.tsx");
  assert.match(table, /deliveredTotalOf\(o\)/);
  assert.match(table, /item \{money\(o\.cents, o\.currency\)\}/);
  const rows = read("src/lib/price-rows.ts");
  assert.match(rows, /cheapest DELIVERED TOTAL first/);
});

test("BUG-08: phone rows show 'In stock as of' from the last-checked time, never a bare 'In stock'", () => {
  const table = read("src/components/PriceTable.tsx");
  assert.match(table, /In stock as of <LiveAgo/);
});

test("BUG-06: the quick view's price-history box no longer reserves 12rem of empty space", () => {
  const qv = read("src/components/QuickView.tsx");
  assert.doesNotMatch(qv, /\[min-height:12rem\]/);
});

test("BUG-07: buy buttons and the market picker are at least 44px / 40px tall", () => {
  const table = read("src/components/PriceTable.tsx");
  assert.match(table, /min-h-11 whitespace-nowrap/);
  assert.match(table, /min-h-10 items-center gap-1 rounded-full/);
});

test("quick-view ads are bigger: CompactCardAds takes a large prop and the quick view passes it", () => {
  const ads = read("src/components/CardAds.tsx");
  assert.match(ads, /large\?: boolean/);
  assert.match(ads, /w-\[136px\]/, "136px cards since 2026-12-03 (owner: bigger)");
  assert.match(ads, /h-\[204px\]/, "a fixed card height: CLS 0");
  const qv = read("src/components/QuickView.tsx");
  assert.match(qv, /<CompactCardAds[^>]*large/);
});

test("Premium ad-free is gone: no boot script, no AdFreeSync, no data-adfree hiding", () => {
  assert.doesNotMatch(read("src/app/layout.tsx"), /ADFREE|AdFreeSync/);
  assert.doesNotMatch(read("src/lib/premium-member.ts"), /ADFREE_BOOT_SCRIPT/);
  assert.doesNotMatch(read("src/app/globals.css"), /html\[data-adfree\]/);
  assert.doesNotMatch(read("src/components/AdDock.tsx"), /data-adfree/);
  assert.doesNotMatch(read("src/components/GutterAds.tsx"), /data-adfree/);
});
