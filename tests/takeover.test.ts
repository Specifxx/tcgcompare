import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  CLOSE_LOCK_MS, LATER_PAGE_MS, MAX_PER_VISIT, TAKEOVER, closeBucket, mergeTiles, nextOpenIn, pageKind, parseViewed,
  rememberViewed, TAKEOVER_ON, takeoverOn, takeoverPathAllowed, takeoverQuery, type TakeoverTile,
} from "../src/lib/takeover";

const t = (key: string, src: "ebay" | "tcgplayer"): TakeoverTile => ({ key, src, from: "hot", href: "/go?x", image: "i", name: key, cents: 100, currency: "USD" });

test("takeover: window to 16 Jan 2027 (owner, 2026-12-16), off switches, core-update quiet", () => {
  const mid = Date.UTC(2026, 11, 14);
  assert.equal(takeoverOn(mid, undefined, false), TAKEOVER_ON, "follows the switch (OFF since 20 Dec 2026, owner)");
  assert.equal(takeoverOn(mid, "off", false), false);
  assert.equal(takeoverOn(mid, undefined, true), false, "CORE_QUIET switches it off");
  assert.equal(takeoverOn(TAKEOVER.end, undefined, false), false);
  assert.ok(TAKEOVER.end <= Date.UTC(2027, 0, 16, 0, 0) + 48 * 3600e3, "not open-ended");
  assert.equal(CLOSE_LOCK_MS, 0, "owner 20 Dec: no timer at all");
  assert.equal(MAX_PER_VISIT, 2);
});

test("takeover: timing and frequency", () => {
  const e = { shows: 0, lastPage: 0, closedAt: 0 };
  assert.equal(nextOpenIn(e, 1, 0), null, "never the landing page (v4)");
  assert.equal(nextOpenIn(e, 2, 0), LATER_PAGE_MS);
  assert.equal(nextOpenIn(e, 3, 0), LATER_PAGE_MS);
  assert.equal(nextOpenIn({ shows: 1, lastPage: 1, closedAt: 0 }, 2, 0), null, "still open: wait");
  assert.equal(nextOpenIn({ shows: 1, lastPage: 1, closedAt: 1000 }, 2, 100_000), null, "the next page is skipped");
  assert.equal(nextOpenIn({ shows: 1, lastPage: 1, closedAt: 1000 }, 3, 100_000), LATER_PAGE_MS, "every second page");
  assert.equal(nextOpenIn({ shows: 1, lastPage: 1, closedAt: 1000 }, 3, 2000), 29_000, "never within 30 s of a close");
  assert.equal(nextOpenIn({ shows: 1, lastPage: 4, closedAt: 1000 }, 4, 1e9), null, "a close stays closed on that page (19 Dec)");
  assert.equal(nextOpenIn({ shows: MAX_PER_VISIT, lastPage: 1, closedAt: 1 }, 9, 1e9), null);
});

test("takeover: never on paying, account, cart or form pages", () => {
  for (const p of ["/premium", "/account/x", "/cart", "/checkout", "/advertise", "/list-your-store", "/contact", "/feedback", "/watches", "/collection", "/go", "/api/takeover", "/embed/x"])
    assert.equal(takeoverPathAllowed(p), false, p);
  for (const p of ["/", "/card/abc", "/sets/x", "/games/pokemon", "/sealed/booster-box", "/blog/x"]) assert.equal(takeoverPathAllowed(p), true, p);
});

test("takeover: tailored query and page kinds", () => {
  assert.equal(pageKind("/card/x"), "product");
  assert.equal(pageKind("/"), "home");
  assert.equal(takeoverQuery("/card/abc", ["old"], "AU"), "/api/takeover?m=AU&p=abc");
  assert.equal(takeoverQuery("/sets/s1", ["old"], "US"), "/api/takeover?m=US&p=old&v=1&s=s1");
  assert.deepEqual(rememberViewed(["a", "b", "c"], "/card/b"), ["b", "a", "c"]);
  assert.deepEqual(parseViewed("not json"), []);
});

test("takeover: TCGplayer only, eBay just fills a short grid", () => {
  const out = mergeTiles([t("e1", "ebay"), t("e2", "ebay")], [t("t1", "tcgplayer"), t("t2", "tcgplayer"), t("t3", "tcgplayer"), t("t4", "tcgplayer")]);
  assert.deepEqual(out.map((x) => x.key), ["t1", "t2", "t3", "t4", "e1", "e2"]);
  assert.deepEqual(mergeTiles([t("e1", "ebay")], Array.from({ length: 9 }, (_, i) => t(`t${i}`, "tcgplayer"))).map((x) => x.key).includes("e1"), false);
  assert.equal(mergeTiles(Array.from({ length: 9 }, (_, i) => t(`e${i}`, "ebay")), Array.from({ length: 9 }, (_, i) => t(`t${i}`, "tcgplayer"))).length, 8);
  assert.equal(closeBucket(5200), "5");
  assert.equal(closeBucket(40_000), "31+");
});

test("takeover: no user-agent check (no cloaking), tagged links, mounted in the layout", () => {
  const c = readFileSync("src/components/Takeover.tsx", "utf8");
  assert.doesNotMatch(c, /userAgent|navigator\.webdriver|googlebot/i);
  assert.match(c, /rel="sponsored nofollow noopener"/);
  assert.match(readFileSync("src/lib/card-ads.ts", "utf8"), /"takeover-ebay"[\s\S]*"takeover-tcg"/);
  assert.match(readFileSync("src/app/layout.tsx", "utf8"), /<Takeover \/>/);
  assert.match(readFileSync("src/app/api/takeover/route.ts", "utf8"), /s-maxage=21600/);
});
