import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import sitemap from "../src/app/sitemap";
import { indexSignals, productsInSet, SET_INDEX_MIN, setById, setIndexable, setInGoogle } from "../src/lib/data";
import { sealedSets } from "../src/lib/hubs";
import { cardIndexable, SISTER_RANKED_LINES } from "../src/lib/indexing";

// Set pages follow their products (DECISIONS.md 2026-11-30): a set is indexed and in the sitemap only when two or more of
// its sealed products are; the rest stay live, noindex and followed.
// A set Search Console still showed demand for is kept indexed by the impression guard (gsc/restore.json, 2026-12-14), unless a
// sister site owns its game; those sets are checked for that, not for the product count.
const restoredSets = new Set<string>(JSON.parse(fs.existsSync("data/gsc/restore.json") ? fs.readFileSync("data/gsc/restore.json", "utf8") : "{}").sets ?? []);
test("a set page is indexable exactly when two or more of its products are", () => {
  for (const s of sealedSets()) {
    if (s.line && SISTER_RANKED_LINES.has(s.line)) assert.equal(setIndexable(s.id), false, `${s.slug} is a sister-ranked game`);
    if (restoredSets.has(s.slug) && !(s.line && SISTER_RANKED_LINES.has(s.line))) {
      assert.equal(setIndexable(s.id), true, `${s.slug} is restored by the impression guard`);
      continue;
    }
    const n = productsInSet(s.id).filter((p) => p.kind === "sealed" && cardIndexable(p, indexSignals(p), setById(s.id))).length;
    assert.equal(setIndexable(s.id), n >= SET_INDEX_MIN, s.slug);
  }
});

test("the sitemap lists only the sets Google is shown", () => {
  const paths = new Set(sitemap().map((e) => new URL(e.url).pathname));
  for (const s of sealedSets()) assert.equal(paths.has(`/sets/${s.slug}`), setInGoogle(s.id), s.slug);
  assert.match(fs.readFileSync("src/app/sets/[slug]/page.tsx", "utf8"), /\.\.\.robotsFor\(setListing\(s\.id\)\)/);
});

test("games whose own site carries the same products are noindex here (owner's cards, 2026-12-20 and 2026-12-23)", () => {
  // SWUCompare and FabCompare copy this site's swu/fab pages one for one; Cyberpunk Compare carries the same sealed products.
  // YGO and Gundam stay indexable: their own sites get about one Google impression a day (2026-12-23).
  for (const line of ["mtg", "pkm", "pkj", "lor", "rb", "cp", "swu", "fab"]) assert.ok(SISTER_RANKED_LINES.has(line), line);
  for (const line of ["ua", "dg", "fw"]) assert.ok(!SISTER_RANKED_LINES.has(line), `${line} merged into this site and stays indexable`);
  for (const line of ["ygo", "gun", "op"]) assert.ok(!SISTER_RANKED_LINES.has(line), `${line} stays in Google here (2026-12-23)`);
});
