// Held back from Google is not held back from everyone (DECISIONS.md, 2026-12-22): a gate that exists for Google names Googlebot, so
// ChatGPT's search index, Bing, Brave and Perplexity can still list the page. A thin page is hidden from every engine, as before.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { robotsFor } from "@/lib/robots-meta";
import { cardInGoogle, productListing, SISTER_RANKED_LINES } from "@/lib/indexing";
import { indexSignals, products, setById, setIndexable, setInGoogle, setListing } from "@/lib/data";
import { productInCore } from "@/lib/google-core";
import { sealedSets } from "@/lib/hubs";

const NOBODY = { index: false, follow: true };

test("only Googlebot is told noindex on a page held back for Google", () => {
  assert.deepEqual(robotsFor("not-google"), { robots: { index: true, follow: true, googleBot: "none" } });
  assert.deepEqual(robotsFor("nobody"), { robots: NOBODY });
  // No key at all: `robots: undefined` would drop the layout's max-image-preview tag (Next replaces the whole field).
  assert.equal("robots" in robotsFor("everyone"), false);
});

test("a sealed product page: open to Google exactly when it was, a sister's game open to the rest, a thin page to nobody", () => {
  const seen = { everyone: 0, "not-google": 0, nobody: 0 };
  for (const p of products()) {
    const set = setById(p.setId);
    const s = indexSignals(p);
    const listing = productListing(p, s, set);
    seen[listing]++;
    assert.equal(listing === "everyone", cardInGoogle(p, s, set), p.slug);
    if (listing === "not-google") {
      const sister = !!set?.line && SISTER_RANKED_LINES.has(set.line);
      assert.ok(sister || !productInCore(p.sealedType, s, set?.releasedOn), `${p.slug} is held back for a sister site or for the short list (lib/google-core.ts)`);
      assert.ok(s.searchShown || (s.storeOffers >= 2 && s.tcgPrice), `${p.slug} has two stores and a market price`);
      assert.notEqual(p.sealedType, "Insert");
    }
  }
  assert.ok(seen["not-google"] > 0 && seen.nobody > 0, JSON.stringify(seen));
});

test("a set page follows the same split", () => {
  for (const s of sealedSets()) {
    const listing = setListing(s.id);
    assert.equal(listing === "everyone", setInGoogle(s.id), s.slug);
    if (setIndexable(s.id)) assert.notEqual(listing, "nobody", `${s.slug} stays open to the other engines`);
  }
});

test("pages spread the tag, so a page open to everyone keeps the site's own", () => {
  for (const f of ["src/app/card/[slug]/page.tsx", "src/app/sets/[slug]/page.tsx", "src/app/singles/[game]/[set]/page.tsx", "src/app/singles/[game]/[set]/[card]/page.tsx"]) {
    const src = fs.readFileSync(f, "utf8");
    assert.match(src, /\.\.\.robotsFor\(/, f);
    assert.doesNotMatch(src, /robots: robotsFor\(/, f);
  }
});
