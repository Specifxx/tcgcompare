import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { homeTitle, TITLE_MAX } from "@/lib/seo-title";
import { ALSO_KNOWN_AS, SAME_AS } from "@/lib/site";

// Owner, 2027-01-02: a Google search for "tcgprices" showed another site of the same name and not ours (DECISIONS.md).
const home = readFileSync("src/app/page.tsx", "utf8");

test("the home page's title opens with the site's name, then what it sells, and fits", () => {
  const t = homeTitle(["TCG Sealed Prices: Booster Boxes, Packs & Cases", "TCG Sealed Prices"]).absolute;
  assert.equal(t, "TCG Prices | TCG Sealed Prices: Booster Boxes, Packs & Cases");
  assert.ok(t.length <= TITLE_MAX);
  assert.equal(homeTitle(["x".repeat(80), "TCG Sealed Prices"]).absolute, "TCG Prices | TCG Sealed Prices");
  assert.match(home, /homeTitle\(\[/);
});

test("the home page tells Google the other ways people write the name", () => {
  assert.deepEqual(ALSO_KNOWN_AS, ["TCGPrices", "tcgprices.app"]);
  assert.match(home, /"@type": "WebSite"[^\n]*alternateName: ALSO_KNOWN_AS/);
});

test("the profiles we claim as this site's own never belong to a sister site", () => {
  assert.ok(SAME_AS.length > 0);
  for (const u of SAME_AS) assert.doesNotMatch(u, /riftcompare|discord\.gg|dexcompare|mtgcompare/i, u);
});
