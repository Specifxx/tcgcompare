import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { boxingPush } from "../src/lib/boxing-push";

// The Boxing Day push (owner, 2026-12-25: "boxing day deals need to be more fancy and more ads").
test("the Boxing Day block runs from Christmas Eve in Australia to New Year's Eve, and not outside it", () => {
  assert.equal(boxingPush(Date.parse("2026-12-20T00:00:00Z")), null);
  assert.equal(boxingPush(Date.parse("2026-12-25T09:00:00Z"))?.label, "Boxing Day");
  assert.equal(boxingPush(Date.parse("2026-12-29T00:00:00Z"))?.label, "Boxing Week");
  assert.equal(boxingPush(Date.parse("2027-01-03T00:00:00Z")), null);
});

test("the block is in the page, labelled, on its own page tag, and never invents a price", () => {
  const src = readFileSync(new URL("../src/components/BoxingDayDeals.tsx", import.meta.url), "utf8");
  assert.match(src, /page="boxing" boxing/);
  assert.doesNotMatch(src, /position:\s*fixed|<dialog|window\.open/);
  assert.doesNotMatch(src, /was \$/i);
  const home = readFileSync(new URL("../src/app/page.tsx", import.meta.url), "utf8");
  assert.match(home, /<MarketSlot slots={boxingSlots\("band"[^\n]*\n\s*<StoreHero/, "the band is the top of the page");
  const ads = readFileSync(new URL("../src/components/InlineAds.tsx", import.meta.url), "utf8");
  assert.match(ads, /if \(props\.boxing\) return <InlineAdsOn/);
});
