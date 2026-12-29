import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LB_TILES, leaderboardOn, leaderboardQuery, leaderboardTiles } from "../src/lib/leaderboard";
import { XP_TESTS } from "../src/lib/xp";

// The leaderboard, test lb1 (owner, 2026-12-29: "a leaderboard ad to either eBay or TCGPlayer that's nicely designed and do some testing to
// see if it actually earns money"). lib/leaderboard.ts, components/Leaderboard.tsx.
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const NOW = Date.parse("2026-12-31T12:00:00Z");
const tile = (over: Record<string, unknown> = {}) => ({ from: "hot" as const, href: "/go?x", image: "a_200w.jpg", name: "Box", cents: 100, currency: "USD", at: "2026-12-31T06:00:00Z", ...over });

test("the bar is on the shopping pages only: never home, a guide, a tool, Premium, an account or a form", () => {
  for (const p of ["/card/x", "/sets", "/sets/x", "/games/pokemon", "/sealed", "/sealed/booster-box", "/preorders", "/movers", "/hot-100", "/stores/x"]) assert.ok(leaderboardOn(p), p);
  for (const p of ["/", "/blog", "/blog/x", "/tools/x", "/premium", "/account", "/login", "/feedback", "/about", "/ja", "/cardx", "/singles"]) assert.ok(!leaderboardOn(p), p);
});

test("three arms, the first one none; the page asks for its own product, set or game", () => {
  assert.deepEqual(XP_TESTS.find((t) => t.id === "lb1")?.arms, ["off", "ebay", "tcg"]);
  assert.equal(leaderboardQuery("/card/pitch-black-booster-box", "US"), "/api/takeover?m=US&g=1&p=pitch-black-booster-box");
  assert.equal(leaderboardQuery("/sets/me05", "AU"), "/api/takeover?m=AU&g=1&s=me05");
  assert.equal(leaderboardQuery("/games/pokemon", "UK"), "/api/takeover?m=UK&g=1&l=pokemon");
  assert.equal(leaderboardQuery("/sets", "US"), "/api/takeover?m=US&g=1");
});

test("never the page's own product, a stale eBay price, or a US listing abroad", () => {
  const list = [tile({ from: "page" }), tile({ name: "A" }), tile({ name: "B" }), tile({ name: "C" }), tile({ name: "D" })];
  assert.deepEqual(leaderboardTiles("tcg", list, "US", NOW).map((t) => t.name), ["A", "B", "C"]);
  assert.equal(leaderboardTiles("ebay", list, "US", NOW).length, LB_TILES);
  assert.equal(leaderboardTiles("ebay", [tile({ at: "2026-12-30T06:00:00Z" }), tile({ at: undefined })], "US", NOW).length, 0);
  assert.equal(leaderboardTiles("ebay", [tile()], "AU", NOW).length, 0);
  assert.equal(leaderboardTiles("ebay", [tile({ currency: "AUD" })], "AU", NOW).length, 1);
  assert.equal(leaderboardTiles("tcg", [tile()], "AU", NOW).length, 1, "TCGplayer ships to Australia");
});

test("the box is held by CSS from the boot script's stamp, and every arm is counted before it draws", () => {
  const css = read("src/styles/shop.css");
  assert.match(css, /\.lb \{ display: none; height: 5\.75rem;/);
  assert.match(css, /:is\(\[data-xp-lb1="tcg"\], \[data-xp-lb1="ebay"\]\):not\(\.capacitor-native\) \.lb \{ display: flex; \}/);
  const src = read("src/components/Leaderboard.tsx");
  assert.ok(src.indexOf('xpSeen("lb1")') < src.indexOf('xpArm("lb1")'));
  const code = src.replace(/^\s*\/\/.*$/gm, "");
  assert.doesNotMatch(code, /amazon|setInterval|setTimeout|window\.open|fixed|sticky/i);
  assert.match(code, /sponsored nofollow/);
});
