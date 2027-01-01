import { readFileSync } from "node:fs";
// The Google core (lib/google-core.ts, 2026-12-27): Google is shown about 230 pages that differ, every other engine all of them.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import sitemap from "@/app/sitemap";
import { indexSignals, products, setById, setIndexable, setListing } from "@/lib/data";
import { gameListing, typeHubListing } from "@/lib/game-hubs";
import { CORE_CASE_STORES, CORE_LIST_MIN, CORE_MIN_STORES, CORE_SEALED_TYPE, currentSet, GOOGLE_CORE_ONLY, productInCore } from "@/lib/google-core";
import { sealedSets } from "@/lib/hubs";
import { cardIndexable, productListing } from "@/lib/indexing";
import { robotsFor } from "@/lib/robots-meta";

const TODAY = "2026-12-27";

test("a product is in the core when it is a current set's booster box that enough stores have", () => {
  const shops = { storeOffers: CORE_MIN_STORES };
  assert.equal(GOOGLE_CORE_ONLY, true);
  assert.equal(productInCore(CORE_SEALED_TYPE, shops, "2026-10-01", TODAY), true);
  assert.equal(productInCore(CORE_SEALED_TYPE, { storeOffers: CORE_MIN_STORES - 1 }, "2026-10-01", TODAY), false, "too few stores");
  assert.equal(productInCore("Booster Pack", shops, "2026-10-01", TODAY), false, "a pack");
  assert.equal(productInCore("Case", { storeOffers: CORE_CASE_STORES }, "2026-10-01", TODAY), true, "a case: fewer shops sell one");
  assert.equal(productInCore("Case", { storeOffers: CORE_CASE_STORES - 1 }, "2026-10-01", TODAY), false);
  assert.equal(productInCore(CORE_SEALED_TYPE, shops, "2023-10-01", TODAY), false, "an old set");
  assert.equal(productInCore("Booster Pack", { storeOffers: 1, searchShown: true }, "2023-10-01", TODAY), true, "Google already shows it to people");
  assert.equal(currentSet(null, TODAY), false, "no release date, no claim");
  assert.equal(currentSet("2027-02-01", TODAY), true, "a set on pre-order");
});

test("what the core leaves out is hidden from Google alone, never from the other engines", () => {
  for (const p of products()) {
    const set = setById(p.setId);
    const s = indexSignals(p);
    if (cardIndexable(p, s, set)) assert.notEqual(productListing(p, s, set), "nobody", p.slug);
  }
  assert.equal(setListing(sealedSets().find((s) => setIndexable(s.id))!.id), "not-google");
  // Packs and cases by name since 2027-01-01 (owner: "booster packs, booster boxes, booster cases, the whole suite").
  assert.equal(typeHubListing("fw", 14, "booster-pack"), "everyone");
  assert.equal(typeHubListing("fw", CORE_LIST_MIN, "case"), "everyone");
  assert.equal(typeHubListing("fw", CORE_LIST_MIN - 1, "case"), "not-google", "a short list");
  assert.equal(typeHubListing("fw", 14, "deck-display"), "not-google");
  assert.equal(typeHubListing("pkm", 100, "case"), "not-google", "DexCompare's game");
  assert.equal(typeHubListing("fw", 14, "booster-box"), "everyone");
  assert.equal(gameListing("pkm"), "not-google", "DexCompare's game");
  assert.equal(gameListing("fw"), "everyone");
  assert.deepEqual(robotsFor("not-google"), { robots: { index: true, follow: true, googleBot: "none" } });
  assert.ok(sitemap().some((e) => e.url.endsWith("/price-report")), "the report is shown to Google since 2026-12-29: one page, our own figures");
});

test("the sitemap is Google's short list, and IndexNow still hears of the rest", () => {
  const n = sitemap().length;
  assert.ok(n > 60 && n < 400, `${n} pages: the core is a few hundred at most`);
  assert.match(fs.readFileSync("scripts/indexnow-submit.ts", "utf8"), /typeHubListing\(line\.id/);
});

test("the Google-only tag never spells out noindex: Brave (Claude's search) drops a page whose <head> holds the word", () => {
  const files = ["src/lib/robots-meta.ts"];
  for (const f of files) {
    const code = readFileSync(f, "utf8").split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join("\n");
    assert.match(code, /googleBot: "none"/, f);
    assert.doesNotMatch(code, /googleBot: \{ index: false|name="googlebot" content="noindex/, f);
  }
});
