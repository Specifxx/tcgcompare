// Compare trading card game prices landing page (SEO, 2026-12-02): the generic
// cross-game head page. No per-game compare page lives here: those would
// duplicate the sister sites' own compare pages.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import sitemap from "../src/app/sitemap";
import { SITE_URL } from "../src/lib/site";
import { LINES } from "../src/lib/lines";
import { gameViews } from "../src/lib/game-hubs";
import { byValue, deals, products, summaryOf } from "../src/lib/data";
import { rankProducts } from "../src/lib/home-demand";
import { SITE } from "../src/site.config";

const read = (p: string) => readFileSync(p, "utf8");
const PAGE = "src/app/compare-trading-card-game-prices/page.tsx";

test("compare TCG prices: in the sitemap, title fits 60, description fits 160", async () => {
  const urls = sitemap().map((e) => e.url);
  assert.ok(urls.includes(`${SITE_URL}/compare-trading-card-game-prices`), "head page is in the sitemap");
  assert.equal(new Set(urls).size, urls.length, "no URL twice");
  const { generateMetadata } = await import("../src/app/compare-trading-card-game-prices/page");
  const md = await generateMetadata();
  const title = (md.title as { absolute: string }).absolute;
  assert.ok(title.length <= 60, `${title.length}: ${title}`);
  assert.match(title, /^Compare (Trading Card Game|TCG) Prices/);
  assert.ok(typeof md.description === "string" && md.description.length <= 160, `${md.description?.length}: ${md.description}`);
  assert.equal(md.alternates?.canonical, "/compare-trading-card-game-prices", "canonical is the page itself");
  const src = read(PAGE);
  assert.ok(src.includes('"@type": "FAQPage"'), "FAQPage JSON-LD for the printed FAQ");
  assert.ok(src.includes('"@type": "ItemList"'), "ItemList JSON-LD for the popular products");
});

test("compare TCG prices: counts come from the site's own data, only the games with sealed product", () => {
  const sealed = products().filter((p) => p.kind === "sealed" && p.sealedType !== "Insert");
  assert.ok(sealed.length >= 4000, `sealed products: ${sealed.length}`);
  // 32 lines (31 until Hellbreak, 1 Jan 2027) are configured, but only the games with sealed product today are listed, and the page reads that count from the
  // data: 30 for most of December 2026, 31 on 1 Jan 2027. A fixed number here failed on the day the last game got a product.
  assert.equal(LINES.length, 32, "configured lines");
  assert.ok(gameViews().length >= 28 && gameViews().length <= LINES.length, `games with sealed product today: ${gameViews().length}`);
  assert.ok(SITE.stores.length >= 1000, `stores: ${SITE.stores.length}`);
  assert.equal(gameViews().reduce((n, v) => n + v.sealed, 0), sealed.length, "per-game counts add up to the sealed catalogue");
  const byGame = [...gameViews()].sort((a, b) => b.sealed - a.sealed);
  assert.equal(byGame[0].line.short, "Magic", "Magic is the biggest sealed market here");
  assert.ok(byGame[0].sealed >= 1000, `Magic sealed: ${byGame[0].sealed}`);
});

test("compare TCG prices: proof lists are demand-ranked, biggest-saving, or dearest first", () => {
  const sealed = products().filter((p) => p.kind === "sealed" && p.sealedType !== "Insert");
  const popular = rankProducts(sealed).slice(0, 10);
  assert.equal(popular.length, 10, "most popular");
  assert.ok(popular.every((p) => sealed.includes(p)), "popular is sealed product");
  const topDeals = deals(10);
  assert.ok(topDeals.length >= 5, `deals: ${topDeals.length}`);
  assert.ok(topDeals.every((d) => d.saving >= 8 && d.saving <= 60), "deals are 8-60% under market");
  const pricey = byValue(sealed.filter((p) => summaryOf(p.id).inStockSources > 0)).slice(0, 10);
  assert.equal(pricey.length, 10, "highest-priced in stock");
  assert.ok(pricey.every((p) => summaryOf(p.id).inStockSources > 0), "highest-priced is in stock");
});

test("compare TCG prices: one sister link only, no per-game compare page here", () => {
  const src = read(PAGE);
  const outbound = src.match(/https:\/\/[a-z0-9.-]+\/[a-z0-9/-]*/gi) ?? [];
  assert.deepEqual(outbound, ["https://dexcompare.io/us/compare-pokemon-card-prices"], `outbound links: ${outbound}`);
  assert.ok(!src.includes("compare-pokemon-card-prices") || src.includes("dexcompare.io/us/compare-pokemon-card-prices"), "the one Pokemon link goes to DexCompare");
  assert.ok(!src.includes("compare-magic"), "no second Magic compare page here");
  assert.ok(!src.includes("compare-one-piece"), "no second One Piece compare page here");
  assert.ok(src.includes('href="/games"'), "by-game section links to the games hub");
  assert.ok(src.includes('href="/sealed"'), "by-type section links to the sealed hub");
  for (const q of ["Where is the cheapest place to buy a booster box?", "Which card games do you compare?", "Is this page for singles?", "What does the market price mean?"]) {
    assert.ok(src.includes(q), q);
  }
});
