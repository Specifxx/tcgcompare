// The home page's top (owner, 2026-12-28): ads right under the hero and a display case each side of its words, the giveaway's small sign.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import type { HomeAdPool, HomeAdTile } from "../src/lib/card-ads";
import { homeAds } from "../src/lib/card-ads";
import { BROWSE_MAX, EBAY_FRESH_MS, pickHomeAds } from "../src/lib/home-ads";

const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");
const NOW = Date.parse("2026-12-28T12:00:00Z");
const tile = (id: number, cents: number, hoursAgo = 1): HomeAdTile => ({ id, name: `Box ${id}`, image: "x_200w.jpg", cents, currency: "USD", url: `https://x/${id}`, at: new Date(NOW - hoursAgo * 3600_000).toISOString() });
const pool = (hours: number): HomeAdPool => ({ tcg: [1, 2, 3, 4, 5, 6, 7, 8].map((i) => tile(i, 9000)), ebay: { US: [1, 2, 3, 4, 5, 6, 7, 8].map((i) => tile(i, 8000, hours)) } });

test("the hero never shows one product twice, and neither card repeats its shop's hero product", () => {
  const p = pickHomeAds(pool(1), "US", NOW);
  assert.ok(p.hero.tcg && p.hero.ebay && p.hero.tcg.id !== p.hero.ebay.id);
  assert.ok(!p.browse.tcg.some((t) => t.id === p.hero.tcg!.id));
  assert.ok(!p.browse.ebay.some((t) => t.id === p.hero.ebay!.id));
  assert.equal(p.browse.tcg.length, BROWSE_MAX);
  assert.ok(p.browse.ebay.every((t) => t.live));
});

test("an eBay price only from a listing read under 26 hours ago on the visitor's own eBay; otherwise a search with no price", () => {
  assert.equal(EBAY_FRESH_MS, 26 * 3600_000);
  assert.ok(pickHomeAds(pool(27), "US", NOW).browse.ebay.every((t) => !t.live), "stale");
  assert.ok(pickHomeAds(pool(1), "UK", NOW).browse.ebay.every((t) => !t.live), "another country's eBay");
  assert.match(src("components/home/HomeAds.tsx"), /t\.live \? money\(t\.cents, t\.currency\) : null/);
});

test("the hero shows the first case at each shop, never a pack or a case over the ceiling (owner, 2026-12-31: cases first)", () => {
  const p = pool(1);
  const kase = (id: number, cents: number): HomeAdTile => ({ ...tile(id, cents), name: `Set ${id} Booster Box Case` });
  p.tcg = [tile(1, 500), kase(2, 500000), kase(3, 90000), kase(4, 80000), tile(5, 9000)];
  p.ebay.US = [tile(1, 500), kase(3, 95000), kase(4, 85000), tile(5, 9500)];
  const ads = pickHomeAds(p, "US", NOW);
  assert.equal(ads.hero.ebay?.id, 3);
  assert.equal(ads.hero.tcg?.id, 4, "TCGplayer's is another case, never eBay's again");
});

test("today's data fills the ads, all in US$ on TCGplayer", () => {
  const t = homeAds().tcg;
  assert.ok(t.length > 3);
  assert.ok(t.every((x) => x.currency === "USD" && x.cents >= 1000));
});

test("tagged, labelled, browser-only links at a reserved height; never Amazon, no traffic gate", () => {
  const ads = src("components/home/HomeAds.tsx");
  assert.match(ads, /rel="sponsored nofollow noopener"/);
  assert.match(ads, /type Spot = "home-browse" \| "home-hero";/);
  assert.match(ads, /tcgAdPrice\(t\.cents, market\)/, "TCGplayer's price stays in US$");
  assert.equal((ads.match(/className="had-ad">Ad</g) ?? []).length, 2);
  assert.match(ads, /useEffect\(\(\) => setNow\(Date\.now\(\)\), \[\]\)/, "nothing until the browser has drawn");
  assert.doesNotMatch(ads.replace(/\/\/.*$/gm, ""), /amazon|adsGate|trafficGate/i);
  assert.match(src("styles/shop.css"), /\.had-browse \{[^}]*height:/);
});

test("the giveaway is one small link in the hero, and there is no band", () => {
  const page = src("app/page.tsx");
  assert.match(page, /sign=\{<GiveawaySign \/>\}/);
  assert.doesNotMatch(page, /GiveawayHomeBanner|GiveawayStrip|GiveawayBand/);
  assert.match(src("components/home/GiveawaySign.tsx"), /className="shop-sign/);
});

test("the look inside Premium is gone, not hidden", () => {
  for (const f of ["HomePeek", "PremiumPeek", "PeekSwitch"]) assert.ok(!existsSync(new URL(`../src/components/plans/${f}.tsx`, import.meta.url)), f);
});
