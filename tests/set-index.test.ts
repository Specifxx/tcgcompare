import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import sitemap from "../src/app/sitemap";
import { indexSignals, productsInSet, SET_INDEX_MIN, setById, setIndexable } from "../src/lib/data";
import { sealedSets } from "../src/lib/hubs";
import { cardIndexable, SISTER_RANKED_LINES } from "../src/lib/indexing";

// Set pages follow their products (DECISIONS.md 2026-11-30): a set is indexed and in the sitemap only when two or more of
// its sealed products are; the rest stay live, noindex and followed.
test("a set page is indexable exactly when two or more of its products are", () => {
  for (const s of sealedSets()) {
    const n = productsInSet(s.id).filter((p) => p.kind === "sealed" && cardIndexable(p, indexSignals(p), setById(s.id))).length;
    assert.equal(setIndexable(s.id), n >= SET_INDEX_MIN, s.slug);
    if (s.line && SISTER_RANKED_LINES.has(s.line)) assert.equal(setIndexable(s.id), false, `${s.slug} is a sister-ranked game`);
  }
});

test("the sitemap lists only indexable sets", () => {
  const paths = new Set(sitemap().map((e) => new URL(e.url).pathname));
  for (const s of sealedSets()) assert.equal(paths.has(`/sets/${s.slug}`), setIndexable(s.id), s.slug);
  assert.match(fs.readFileSync("src/app/sets/[slug]/page.tsx", "utf8"), /setIndexable\(s\.id\) \? \{\} : \{ robots: \{ index: false, follow: true \} \}/);
});
