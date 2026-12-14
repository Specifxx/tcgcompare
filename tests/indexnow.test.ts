import { test } from "node:test";
import assert from "node:assert/strict";
import { pick, MAX_URLS } from "../scripts/indexnow-submit";

test("IndexNow sends only never-sent URLs and 5%+ price moves", () => {
  const sent = { "u/a": 1000, "u/b": 1000, "u/c": null };
  const got = pick([
    { url: "u/a", cents: 1049 }, // 4.9%: not sent
    { url: "u/b", cents: 1050 }, // 5%: sent
    { url: "u/c", cents: null }, // sent before, no price: not again
    { url: "u/d", cents: 500 }, // new
  ], sent);
  assert.deepEqual(got.sort(), ["u/b", "u/d"]);
  assert.equal(pick([{ url: "u/a", cents: 1000 }], sent).length, 0);
});

test("IndexNow caps a run and sends the dearest first", () => {
  const c = Array.from({ length: MAX_URLS + 50 }, (_, i) => ({ url: `u/${i}`, cents: i + 1 }));
  const got = pick(c, {});
  assert.equal(got.length, MAX_URLS);
  assert.equal(got[0], `u/${MAX_URLS + 49}`);
});

import { restoreList, slugAfter } from "../scripts/gsc-weekly";
test("impression guard: every noindexed page with more than 10 impressions comes back, every week (2026-12-14)", () => {
  const pages = [{ slug: "a", impressions: 40 }, { slug: "b", impressions: 5 }, { slug: "c", impressions: 90 }, { slug: "a", impressions: 12 }];
  const no = new Set(["a", "b"]);
  assert.deepEqual(restoreList(pages, no), ["a"]);
  assert.deepEqual(restoreList([], no), []);
  assert.equal(slugAfter("sets", "https://tcgprices.app/sets/promo-cards"), "promo-cards");
  assert.equal(slugAfter("card", "https://tcgprices.app/card/unova-heavy-hitters-premium-collection"), "unova-heavy-hitters-premium-collection");
  assert.equal(slugAfter("sets", "https://tcgprices.app/card/x"), null);
  assert.equal(slugAfter("card", "https://tcgprices.app/singles/pokemon/base/card"), null);
});

test("the IndexNow commit step is a no-op when no record was written (no key)", async () => {
  const { readFileSync } = await import("node:fs");
  const wf = readFileSync(".github/workflows/refresh-prices.yml", "utf8");
  const step = wf.slice(wf.indexOf("name: Commit IndexNow state"));
  const guard = step.indexOf("[ -f data/state/indexnow.json ] || exit 0");
  assert.ok(guard > 0, "the step must skip when the file does not exist");
  assert.ok(guard < step.indexOf("git add data/state/indexnow.json"), "the guard must run before git add");
});

test("IndexNow always has a key: the route and the script share indexNowKey()", async () => {
  const { indexNowKey, INDEXNOW_PUBLIC_KEY } = await import("../src/lib/indexnow-key");
  const saved = process.env.INDEXNOW_KEY;
  delete process.env.INDEXNOW_KEY;
  assert.match(INDEXNOW_PUBLIC_KEY, /^[0-9a-f]{32}$/);
  assert.equal(indexNowKey(), INDEXNOW_PUBLIC_KEY);
  if (saved !== undefined) process.env.INDEXNOW_KEY = saved;
  const fs = await import("node:fs");
  assert.match(fs.readFileSync("src/app/indexnow-key.txt/route.ts", "utf8"), /indexNowKey\(\)/);
  assert.doesNotMatch(fs.readFileSync("scripts/indexnow-submit.ts", "utf8"), /INDEXNOW_KEY not set/);
});
