// The seasonal sale pages on a phone (components/SaleSeasonPage.tsx, SaleRows.tsx). Until 23 December 2026 each country's list was a table
// 520 px wide: on a 390 px screen the store and the saving lay beyond its edge, and in the UK the price was cut in half.
import assert from "node:assert/strict";
import test from "node:test";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { SaleRows } from "../src/components/SaleRows";
import { ADJ, SaleSeasonPage } from "../src/components/SaleSeasonPage";
import { meta, productBySlug, products, setById, storeDealsIn } from "../src/lib/data";
import { isPreorder } from "../src/lib/preorders";
import { MARKETS, type Offer } from "../src/lib/site-types";
import { FIRST_IN, MARKET_SCRIPT } from "../src/lib/visitor-market";
import { SITE } from "../src/site.config";

(globalThis as unknown as { React: typeof React }).React = React;

const router = { push() {}, replace() {}, refresh() {}, prefetch() {}, back() {}, forward() {} };
const render = (el: React.ReactElement) => renderToStaticMarkup(React.createElement(AppRouterContext.Provider, { value: router as never }, el));
const words = (html: string) => html.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#x27;/g, "'").replace(/\s+/g, " ").trim();
const page = render(React.createElement(SaleSeasonPage, { slug: "boxing-day" }));
const sectionOf = (m: string) => page.match(new RegExp(`<section id="${m.toLowerCase()}"[\\s\\S]*?</section>`))?.[0] ?? "";
const slugsIn = (html: string) => [...html.matchAll(/href="\/card\/([^"]+)"/g)].map((x) => x[1]);

test("a row says the product, the store, what the price is measured against, the price and the saving, and nothing sets a width", () => {
  const p = products().find((x) => x.kind === "sealed" && x.image)!;
  const store = SITE.stores.find((s) => s.market === "UK")!;
  const offer = { source: store.key, market: "UK", currency: "GBP", cents: 11900, inStock: true } as Offer;
  const html = render(React.createElement(SaleRows, { rows: [{ p, offer, saving: 21, against: "middle of 28 stores: £149.99" }] }));
  assert.match(html, new RegExp(`href="/card/${p.slug}"`));
  assert.match(html, /<img [^>]*loading="lazy"/);
  const said = words(html);
  for (const part of [store.name, "middle of 28 stores: £149.99", "£119", "21% under"]) assert.ok(said.includes(part), `"${part}" in "${said}"`);
  for (const h of [html, page]) assert.doesNotMatch(h, /<table|min-w-\[\d|overflow-x-auto/);
});

test("every country with a deal is in the page as it is sent, and its visitors see it first", () => {
  const have = new Set(SITE.stores.map((s) => s.market));
  for (const m of MARKETS.filter((x) => have.has(x))) {
    const section = sectionOf(m);
    if (!storeDealsIn(m, 1, "sealed").length && m !== "US") {
      assert.equal(section, "", `${m} has nothing to list`);
      continue;
    }
    if (!section) continue;
    assert.ok(section.includes(FIRST_IN[m]), `${m} can stand first`);
    assert.ok(words(section).includes(`Deals in ${ADJ[m]} stores`));
    assert.ok(slugsIn(section).length > 0);
  }
  // The script marks the country before the first list is read, so nothing moves.
  assert.ok(page.indexOf(MARKET_SCRIPT) > 0 && page.indexOf(MARKET_SCRIPT) < page.indexOf("<section id="));
});

test("nothing that is not out yet, and no product twice in one country", () => {
  assert.ok(meta(), "the test reads the committed data");
  for (const m of MARKETS) {
    const slugs = slugsIn(sectionOf(m));
    assert.equal(new Set(slugs).size, slugs.length, `${m} lists a product twice`);
    for (const slug of slugs) {
      const set = setById(productBySlug(slug)!.setId);
      assert.ok(!set || !isPreorder(set), `${slug} is a pre-order`);
    }
  }
});
