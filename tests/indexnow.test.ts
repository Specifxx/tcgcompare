import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { changed, fingerprint, MAX_URLS, pages, pick, productWords } from "../scripts/indexnow-submit";
import { products, setListing, sets } from "@/lib/data";
import { SITE_URL } from "@/lib/site";

test("IndexNow: a page is news when it was never sent, moved 5% or more, or says something else", () => {
  assert.equal(changed(undefined, null), true, "never sent");
  assert.equal(changed(1000, 1049), false, "4.9%");
  assert.equal(changed(1000, 1050), true, "5%");
  assert.equal(changed(1000, 950), true, "5% down");
  assert.equal(changed(1000, null), false, "sold out: the page is still there, and is sent again when a new price comes");
  assert.equal(changed(null, 1000), true, "its first price");
  assert.equal(changed("a1", "a1"), false, "the same words");
  assert.equal(changed("a1", "b2"), true, "other words");
  assert.equal(changed(null, "a1"), true, "sent before its words were kept");
  assert.equal(changed(null, null), false, "nothing to compare: once");
});

test("IndexNow caps a run: lists, sets and guides first, then products, dearest first", () => {
  const c = Array.from({ length: MAX_URLS + 50 }, (_, i) => ({ url: `u/${i}`, is: i + 1 }));
  const got = pick([...c, { url: "u/set", is: "a1" }, { url: "u/about", is: null }], {});
  assert.equal(got.length, MAX_URLS);
  assert.deepEqual(got.slice(0, 2), ["u/set", `u/${MAX_URLS + 49}`]);
  assert.equal(pick([{ url: "u/a", is: 1000 }], { "u/a": 1000 }).length, 0);
});

test("IndexNow: every open page is on the list once, none that is closed to everyone, and sets, games and pre-orders by their words", () => {
  const all = pages();
  const is = new Map(all.map((p) => [p.url.slice(SITE_URL.length) || "/", p.is]));
  assert.equal(is.size, all.length, "no address twice");
  for (const s of sets()) if (setListing(s.id) === "nobody") assert.ok(!is.has(`/sets/${s.slug}`), `/sets/${s.slug} is closed to everyone`);
  for (const [p, v] of is) if (/^\/(sets|games|preorders|sealed)(\/|$)|^\/blog\//.test(p)) assert.equal(typeof v, "string", `${p} is compared by its words`);
  assert.ok([...is.keys()].some((p) => p.startsWith("/preorders/")), "the pre-order pages, never sent until 2026-12-22");
  assert.ok(products().some((p) => typeof is.get(`/card/${p.slug}`) === "number"), "products by their price");
  assert.deepEqual(pages(), all, "the same data says the same thing: nothing is sent twice for it");
});

test("IndexNow: a line that only grew a day older is the same line, and the product sentence has a fingerprint of its own", () => {
  assert.match(productWords(), /^[0-9a-f]{8}$/);
  assert.notEqual(fingerprint("Booster Box US$149.97 at A"), fingerprint("Booster Box US$149.97 at B"));
  const src = readFileSync("scripts/indexnow-submit.ts", "utf8");
  assert.equal(src.match(/day: null/g)?.length, 3, "sets, games and products are read without their day");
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

test("the ping waits for the release, and its commit step is a no-op when no record was written", () => {
  const wf = readFileSync(".github/workflows/refresh-prices.yml", "utf8");
  const at = ["name: Commit data", "run: bash scripts/wait-release.sh", "steps.live.outcome == 'success'", "run: npx tsx scripts/indexnow-submit.ts", "name: Commit IndexNow state"].map((x) => wf.indexOf(x));
  assert.ok(at.every((x) => x > 0) && at.every((x, i) => !i || x > at[i - 1]), "commit, wait, ping only when live, keep the record");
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
