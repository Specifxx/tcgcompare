// Long price lists on the full page (owner, 2026-12-09; lib/row-filter.ts): the pinned eBay and TCGplayer rows stay on top, then the
// tools bar and the cheapest ten in-stock stores in the server HTML, then "Show all N". The quick view keeps its own cap.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PriceTable } from "../src/components/PriceTable";
import type { Offer } from "../src/lib/site-types";

(globalThis as unknown as { React: typeof React }).React = React;

const offer = (source: string, cents: number, inStock = true, extra: Partial<Offer> = {}): Offer => ({ source, market: "US", currency: "USD", cents, inStock, url: `https://${source}.example/p`, title: source, ...extra });
const render = (el: React.ReactElement) => {
  const err = console.error;
  console.error = () => {};
  try {
    return renderToStaticMarkup(el);
  } finally {
    console.error = err;
  }
};
const props = { ebayQuery: "X Booster Box", tcgUrl: "https://www.tcgplayer.com/product/1", fx: { USD: 1 }, productId: 1, page: "card", product: "X Booster Box" };

test("a long table: eBay and TCGplayer pinned, the tools bar, the cheapest ten stores, Show all", () => {
  const offers = [offer("tcgplayer", 4900), ...Array.from({ length: 14 }, (_, i) => offer(`open${i}`, 5000 + i * 100)), ...Array.from({ length: 6 }, (_, i) => offer(`sold${i}`, 3000 + i, false))];
  const html = render(React.createElement(PriceTable, { ...props, offers }));
  assert.ok(html.indexOf("ebay.") < html.indexOf("data-row-tools"), "eBay above the tools");
  assert.ok(html.indexOf("tcgplayer.example") < html.indexOf("data-row-tools"), "TCGplayer above the tools");
  assert.ok(html.indexOf("data-row-tools") < html.indexOf("open0.example"));
  for (let i = 0; i < 10; i++) assert.match(html, new RegExp(`open${i}\\.example`));
  for (let i = 10; i < 14; i++) assert.doesNotMatch(html, new RegExp(`open${i}\\.example`), `open${i} folded`);
  for (let i = 0; i < 6; i++) assert.doesNotMatch(html, new RegExp(`sold${i}\\.example`), `sold${i} behind the In stock chip`);
  assert.match(html, /placeholder="Find a store \(20\)"/);
  assert.match(html, /Show all 14 in-stock stores/);
  assert.match(html, /15 in stock · \$49\.00 to \$63\.00/, "TCGplayer counts in the range, eBay's search does not");
  assert.doesNotMatch(html, /out-of-stock listing/, "the chip replaces the out-of-stock fold");
});

test("a short table and the quick view are drawn as before, with no tools", () => {
  const short = Array.from({ length: 12 }, (_, i) => offer(`s${i}`, 5000 + i * 100));
  assert.doesNotMatch(render(React.createElement(PriceTable, { ...props, offers: short })), /data-row-tools/);
  const long = Array.from({ length: 30 }, (_, i) => offer(`s${i}`, 5000 + i * 100));
  const qv = render(React.createElement(PriceTable, { ...props, offers: long, maxRows: 10, tableId: null }));
  assert.doesNotMatch(qv, /data-row-tools|Show all/);
});
