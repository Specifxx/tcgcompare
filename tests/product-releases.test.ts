import { test } from "node:test";
import assert from "node:assert/strict";
import { PRODUCT_RELEASES, ownPreorder, withOwnRelease } from "../src/lib/product-releases";
import { isPreorder } from "../src/lib/preorders";
import { priceOf, productById, releaseSetOf, setById } from "../src/lib/data";
import type { SetInfo } from "../src/lib/site-types";

const MISC: SetInfo = { id: 2374, name: "Miscellaneous Cards & Products", code: "MCAP", slug: "misc", releasedOn: "2018-11-16", productCount: 9, upcoming: false };

test("a box with its own day is a pre-order until that day, whatever its set says", () => {
  const p = { id: 736404 }; // Pokemon Day 2027 Collection, out 29 January 2027; it read "in stock" on 28 December 2026
  assert.equal(isPreorder(withOwnRelease(p, MISC, "2026-12-29"), "2026-12-29"), true);
  assert.equal(isPreorder(withOwnRelease(p, MISC, "2027-01-29"), "2027-01-29"), false, "out on the day");
  assert.equal(withOwnRelease(p, MISC, "2027-03-01").releasedOn, "2027-01-29", "and dated by its own day afterwards, not 2018");
  assert.equal(ownPreorder(p.id, "2027-01-28"), true);
});

test("every other product keeps its set, the same object", () => {
  assert.equal(withOwnRelease({ id: 545403 }, MISC, "2026-12-29"), MISC); // Iono Premium Tournament Collection Box
  assert.equal(withOwnRelease({ id: 736404 }, null), null);
});

test("each entry has a real day and a source, and is the product it says", () => {
  for (const [id, r] of Object.entries(PRODUCT_RELEASES)) {
    assert.match(r.releasedOn, /^20\d\d-\d\d-\d\d$/);
    assert.match(r.source, /^https:\/\//);
    const p = productById(Number(id));
    if (p) assert.equal(p.name, r.name);
  }
});

test("before the day no store row of such a product reads as plain in stock; the set itself is untouched", () => {
  for (const id of Object.keys(PRODUCT_RELEASES).map(Number)) {
    const p = productById(id);
    if (!p || !ownPreorder(id)) continue;
    for (const o of priceOf(id).offers) if (o.inStock && o.source !== "tcgplayer" && o.source !== "ebay") assert.equal(o.preorder, true, `${p.name} at ${o.source}`);
    assert.equal(isPreorder(releaseSetOf(p)!), true);
    assert.equal(setById(p.setId)!.upcoming, false);
  }
});
