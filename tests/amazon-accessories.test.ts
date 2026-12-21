// Amazon card-care picks in the quick view (owner, 2026-12-16: "more amazon links on ... quickviews and our other sites"). Exact
// product-name searches through /go (tagged there, sub-tag amazon-accessory-qv), an Ad label, the Associates statement, no
// price, US/UK/CA only, never in a pop-up or dock.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AMAZON_PICKS_ON, accessoryEligible, ACCESSORY_PICKS, ACCESSORY_PLACEMENT, ACCESSORY_XMAS_UNTIL, accessorySearch, showsAccessories } from "@/lib/amazon-accessories";
import { AMAZON_STORES, subId, tagged } from "@/lib/affiliate";
import { AmazonAccessories } from "@/components/AmazonAccessories";

(globalThis as { React?: typeof React }).React = React;
const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");

test("only the US, the UK and Canada", () => {
  for (const m of ["US", "UK", "CA", "AU", "EU", "SG"] as const) assert.equal(accessoryEligible(m), ["US", "UK", "CA"].includes(m), m);
  assert.equal(AMAZON_PICKS_ON, false, "picks switched off 21 Dec");
  assert.equal(showsAccessories("US"), false);
});

test("each link: an exact product name on the market's own Amazon, tagged by /go with the market's tag and the qv sub-tag", { skip: AMAZON_PICKS_ON ? false : "picks switched off (owner, 2026-12-21)" }, () => {
  for (const m of ["US", "UK", "CA"] as const) {
    for (const p of ACCESSORY_PICKS) {
      const raw = new URL(accessorySearch(m, p)!);
      assert.equal(raw.host, AMAZON_STORES[m]!.host);
      assert.equal(raw.searchParams.get("k"), p.query);
      assert.ok(p.query.split(" ").length >= 4, "a product name, never a bare keyword");
      const out = new URL(tagged(raw.toString(), subId(m, ACCESSORY_PLACEMENT, 42)));
      assert.equal(out.searchParams.get("tag"), AMAZON_STORES[m]!.tag);
      assert.equal(out.searchParams.get("ascsubtag"), `${subId(m, "amazon-accessory-qv", 42)}`);
    }
  }
  assert.equal(accessorySearch("AU", ACCESSORY_PICKS[0]), null);
});

test("the strip: Ad, statement, sponsored /go links from amazon-accessory-qv, no price; nothing outside US/UK/CA", { skip: AMAZON_PICKS_ON ? false : "picks switched off (owner, 2026-12-21)" }, () => {
  const html = renderToStaticMarkup(React.createElement(AmazonAccessories, { productId: 42, market: "US", now: ACCESSORY_XMAS_UNTIL - 1 }));
  assert.match(html, />Ad</);
  assert.match(html, /Stocking stuffers/);
  assert.match(html, /As an Amazon Associate we earn from qualifying purchases\./);
  const links = [...html.matchAll(/<a href="([^"]*)" rel="([^"]*)"/g)];
  assert.equal(links.length, ACCESSORY_PICKS.length);
  for (const [, href, rel] of links) {
    assert.match(rel, /sponsored/);
    const q = new URLSearchParams(href.replace(/&amp;/g, "&").split("?")[1]);
    assert.equal(q.get("s"), "amazon");
    assert.equal(q.get("from"), "amazon-accessory-qv");
  }
  assert.doesNotMatch(html.replace(/href="[^"]*"/g, ""), /[$£€]\s?\d|\d+\.\d{2}/, "no price");
  assert.doesNotMatch(html, /<h[1-6]/);
  assert.match(renderToStaticMarkup(React.createElement(AmazonAccessories, { productId: 42, market: "US", now: ACCESSORY_XMAS_UNTIL })), /Protect your pulls/);
  assert.equal(renderToStaticMarkup(React.createElement(AmazonAccessories, { productId: 42, market: "AU" })), "");
});

test("in the quick view, never in a pop-up or the dock", () => {
  assert.match(src("components/QuickView.tsx"), /<AmazonAccessories productId=\{data\.id\}/);
  for (const f of ["components/AdDock.tsx", "components/AdBanners.tsx"]) assert.doesNotMatch(src(f), /AmazonAccessories/, f);
});
