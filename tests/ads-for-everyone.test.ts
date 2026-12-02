// Every visitor sees the same ads (owner, 2026-12-02): Premium, signed-in and signed-out alike, on every page.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { hasOwnAds } from "../src/components/SiteBanner";

test("no route gate hides an ad", () => {
  assert.ok(!existsSync("src/components/AdRouteGate.tsx") && !existsSync("src/lib/ad-free-paths.ts"));
  const layout = readFileSync("src/app/layout.tsx", "utf8");
  assert.doesNotMatch(layout, /AdRouteGate|adFreePath/);
  assert.match(layout, /<GutterAds /);
  assert.match(layout, /<DockAds /);
  assert.match(layout, /<SiteBanner /);
});

test("the utility pages get the layout banner, the pages with their own block do not get two", () => {
  for (const p of ["/premium", "/account", "/collection", "/watching", "/giveaway", "/login", "/about", "/guides/x"]) assert.equal(hasOwnAds(p), false, p);
  for (const p of ["/", "/card/x", "/sets/x", "/sealed", "/sealed/booster-box", "/games/pokemon"]) assert.equal(hasOwnAds(p), true, p);
});

test("no ad unit reads who is visiting", () => {
  for (const f of ["SiteBanner", "AdBanners", "GutterAds", "DockAds", "InlineAds", "TcgSalePopup", "HolidayStrip"]) {
    const src = readFileSync(`src/components/${f}.tsx`, "utf8").replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
    assert.doesNotMatch(src, /premium-member|readStored|usePremium|isPremium|isMember|cookies\(|document\.cookie|localStorage\.getItem\(["']\w*(auth|premium|member)/i, f);
  }
});
