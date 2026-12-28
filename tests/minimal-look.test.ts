// The minimal look (owner, 2026-11-13: "we're making things too complicated … get rid of the products on the hero … cull the
// features that we show … minimalistic, dynamic, aesthetic and smooth"; DECISIONS.md, "the minimal look"). Pinned here: ONE
// navigation (no sidebar, no ad in it); a hero of words, a search and a few ways in (never a product); products straight after it,
// on one tabbed shelf whose every list is in the HTML; the reading matter folded but still an <h2> of the page; one ad block a
// page; list pages with their products first; the card that says a product in four lines; motion that is CSS only and off for
// prefers-reduced-motion; and that what a crawler reads did not move.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { SITE } from "../src/site.config";
import { deals, products } from "../src/lib/data";
import { navGroups } from "../src/lib/nav";
import { shopNav } from "../src/lib/shop-nav";
import { headerNavItems } from "../src/components/Header";
import { HeaderNavItems } from "../src/components/HeaderNav";
import { Fold, Folds } from "../src/components/Fold";
import { Tabs } from "../src/components/Tabs";
import { DealGrid, TileGrid } from "../src/components/ProductTile";
import { ShopWindow, WaysIn } from "../src/components/home/Store";
import { GOLD_TOOLS } from "../src/lib/plans";

// The look inside Premium shows the first tool with rows today, so its heading is a tool's name that can change from one day to the next.
const LOOK_INSIDE = "the look inside Premium";
const outline = (h: string) => (GOLD_TOOLS.some((t) => t.name === h) ? LOOK_INSIDE : h);

(globalThis as unknown as { React: typeof React }).React = React;

const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");
/** A source file without its comments: a pin is about what a file does, never about the words that explain it. */
const code = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const css = src("app/globals.css");
const shop = src("styles/shop.css");
const text = (html: string) => html.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#x27;/g, "'").replace(/\s+/g, " ").trim();
const count = (s: string, re: RegExp) => (s.match(re) ?? []).length;
/** Every href anywhere inside a menu, whatever its shape (a list of groups, a list of columns). */
const hrefsIn = (menu: unknown) => [...JSON.stringify(menu ?? []).matchAll(/"href":"([^"]+)"/g)].map((m) => m[1]);

function render(el: React.ReactElement): string {
  const router = { push() {}, replace() {}, refresh() {}, prefetch() {}, back() {}, forward() {} };
  const err = console.error;
  console.error = () => {};
  try {
    return renderToStaticMarkup(React.createElement(AppRouterContext.Provider, { value: router as never }, el));
  } finally {
    console.error = err;
  }
}

async function home(): Promise<string> {
  const { default: Home } = await import("../src/app/page");
  return render(React.createElement(Home));
}

test("one navigation: no sidebar, five sections at most, no ad in it, and every link the sidebar had is still in the HTML", () => {
  const layout = code(src("app/layout.tsx"));
  assert.doesNotMatch(layout, /SideNav|<aside|max-w-shell/, "no sidebar beside the page");
  assert.ok(!existsSync(new URL("../src/components/SideNav.tsx", import.meta.url)), "the sidebar is deleted, not hidden");
  const header = code(src("components/Header.tsx"));
  assert.doesNotMatch(header, /ebay|goHref/i, "no ad in the header");
  assert.doesNotMatch(code(src("components/MobileMenu.tsx")), /ebay|goHref/i, "no ad in the phone menu");
  // The phone menu is a <dialog> in the server HTML at every width, and it is handed every group the sidebar listed.
  assert.match(header, /const groups = navGroups\(\{ history, sale, preorder, shop: shop\.groups \}\);/);
  assert.match(header, /<MobileMenu groups=\{groups\} className="xl:hidden" \/>/);
  const items = headerNavItems(navGroups({ shop: [] }), shopNav().menus);
  // Six since 6 Dec 2026: Singles is one of the two products and sits in the row beside Sealed (owner's request).
  assert.ok(items.length >= 4 && items.length <= 6, `${items.length} sections`);
  for (const i of items) assert.doesNotMatch(i.label, /ebay|friday|monday/i, `${i.label} is a section, not an ad or a sale`);
  // Everything that is not a product type or a set (deals, stores, tools, guides…) is one click away in a header menu.
  const inMenus = new Set(items.flatMap((i) => [i.href, ...hrefsIn(i.menu)]));
  for (const l of navGroups({ shop: [] }).flatMap((g) => g.links)) assert.ok(inMenus.has(l.href), `${l.href} is in a header menu`);
  // And the shopping menus hold real links: the product types and the newest sets.
  assert.ok(hrefsIn(items.find((i) => i.label === "Sealed")!.menu).some((h) => h.startsWith("/sealed/")), "Sealed opens the product types");
  assert.ok(hrefsIn(items.find((i) => i.label === "Sets")!.menu).some((h) => h.startsWith("/sets/")), "Sets opens the sets");
  assert.equal(items[0].label, "Games", "the games lead the row");
  assert.ok(hrefsIn(items[0].menu).some((h) => h.startsWith("/games/")), "Games opens the games");
  assert.match(readFileSync(new URL("../tailwind.config.ts", import.meta.url), "utf8"), /maxWidth: \{ page: "1320px" \}/, "one centred column");
});

// Lighthouse's SEO check ("Links do not have descriptive text") and a screen reader's list of links both read a link's text alone.
// "More" → /tools failed it on every page until 2026-11-13: the label stays, and words that are read but never drawn finish it.
test("every header link says where it goes: a label that says nothing alone is finished in words that are read, never drawn", () => {
  const SAYS_NOTHING = new Set(["click here", "click this", "go", "here", "information", "learn more", "more", "more info", "more information", "right here", "read more", "see more", "start", "this"]);
  const items = headerNavItems(navGroups({ shop: [] }), shopNav().menus);
  const html = render(React.createElement(HeaderNavItems, { items }));
  const links = [...html.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/g)].map((m) => text(m[1]));
  assert.ok(links.length > items.length, `${links.length} links: the sections and what their menus hold`);
  for (const l of links) assert.ok(l && !SAYS_NOTHING.has(l.toLowerCase()), `a header link reads "${l}"`);
  assert.match(html, />More<span class="sr-only"> tools and guides<\/span><\/a>/, "the label is still More to the eye");
  assert.ok(links.includes("More tools and guides"));
});

test("the shop window: words, a search, a few ways in and the shelves; server markup, one full screen (owner, 2026-12-25), motion only for those who want it", () => {
  const ways = React.createElement(WaysIn, { label: "Popular pages", links: [{ href: "/sealed/booster-box", label: "Booster boxes" }, { href: "/tools/deal-finder", label: "Deals" }] });
  const html = render(React.createElement(ShopWindow, { shelves: React.createElement("div", { className: "shelves" }) }, React.createElement("h1", { className: "shop-h1" }, "Headline"), ways));
  assert.match(html, /^<section class="shop-window "><div class="shop-window-in"><div class="shop-words"><h1 class="shop-h1">Headline<\/h1>/);
  assert.match(html, /<ul class="shop-ways" aria-label="Popular pages">/);
  assert.match(html, /href="\/sealed\/booster-box"/);
  assert.doesNotMatch(src("components/home/Store.tsx"), /^"use client"/, "a server component");
  assert.match(shop, /\.shop-window[^{]*\{[^}]*100svh/, "it fills the window");
  // The shelves slide with the scroll only without a reduced-motion preference, and nothing in the window is ever hidden by motion.
  const at = shop.indexOf("@media screen and (prefers-reduced-motion: no-preference)");
  assert.ok(at > 0 && shop.indexOf("animation: shelf-up") > at);
  for (const k of ["shelf-up", "shelf-up-far", "shelf-down"]) assert.match(shop, new RegExp(`@keyframes ${k} \\{ to \\{ transform: translateY`), `${k} is a transform`);
});

test("Tabs: every panel is in the server HTML (a crawler reads all of them), the first chosen, the rest hidden", () => {
  const html = render(
    React.createElement(Tabs, {
      label: "Sealed products",
      tabs: [
        { label: "Booster boxes", count: 8, panel: React.createElement("a", { href: "/card/a" }, "A") },
        { label: "Pre-orders", panel: React.createElement("a", { href: "/card/b" }, "B") },
        { label: "Deals", panel: React.createElement("a", { href: "/card/c" }, "C") },
      ],
    }),
  );
  assert.match(html, /<div role="tablist" aria-label="Sealed products" class="tabs-list">/);
  assert.equal(count(html, /role="tab"/g), 3);
  assert.equal(count(html, /aria-selected="true"/g), 1);
  assert.match(html, /<button type="button" role="tab" id="[^"]+-t0" aria-selected="true" aria-controls="[^"]+-p0" tabindex="0" class="tab">Booster boxes<span class="tab-count">8<\/span><\/button>/);
  assert.equal(count(html, /role="tabpanel"/g), 3);
  assert.equal(count(html, /role="tabpanel"[^>]* hidden=""/g), 2, "the panels not chosen are hidden, not absent");
  for (const h of ["/card/a", "/card/b", "/card/c"]) assert.match(html, new RegExp(`href="${h}"`), `${h} is in the HTML`);
  assert.equal(render(React.createElement(Tabs, { label: "x", tabs: [] })), "", "no tabs, no markup");
  const tabs = src("components/Tabs.tsx");
  for (const k of ["ArrowRight", "ArrowLeft", '"Home"', '"End"', "aria-controls", "aria-labelledby"]) assert.ok(tabs.includes(k), `the WAI-ARIA tabs pattern: ${k}`);
  assert.doesNotMatch(code(tabs), /fetch\(|useEffect/, "a change of tab costs no request");
});

test("Fold: reading matter stays in the HTML as a closed <details>, its heading still an <h2> of the page", () => {
  const html = render(React.createElement(Folds, { label: "More", children: React.createElement(Fold, { id: "guides-h", title: "Guides", "data-x": "y", children: React.createElement("p", null, "Words a crawler reads.") }) }));
  assert.match(html, /^<section aria-label="More" class="mt-20 sm:mt-24 border-t border-line"><details class="fold" data-fold="guides-h" data-x="y"><summary><h2 id="guides-h">Guides<\/h2>/);
  assert.match(html, /<div class="fold-body"><p>Words a crawler reads\.<\/p><\/div><\/details>/);
  assert.doesNotMatch(html, /<details[^>]* open/, "closed until asked for");
  assert.match(render(React.createElement(Fold, { id: "x", title: "T", open: true, children: "y" })), /^<details class="fold" open=""/);
  assert.doesNotMatch(src("components/Fold.tsx"), /^"use client"|useState|onClick/m, "a native <details>: no script");
});

test("the home page as a shop window (owner, 2026-11-28): full-screen window, rows of products, the games, the guides, one ad block, the questions", () => {
  const page = src("app/page.tsx");
  const order = ["<ShopWindow", "</ShopWindow>", 'id="boxes-h"', "<GameRows", "<HomeGuides", 'id="deals-h"', "<HomePeek", "<InlineAds", "Frequently asked questions"];
  let at = -1;
  for (const k of order) {
    const i = page.indexOf(k, at + 1);
    assert.ok(i > at, `${k} comes next`);
    at = i;
  }
  const hero = code(page.slice(page.indexOf("<ShopWindow"), page.indexOf("</ShopWindow>")));
  // The hero may show today's most-opened product of each game (owner, 2026-11-28: "like TCG Player"), never an ad.
  assert.doesNotMatch(hero, /InlineAds|EbayCallout|AdSlot|cardAds/, "no ad in the hero");
  assert.match(hero, /<h1 className="shop-h1">\{SITE\.gameShort\} Booster Box Prices<\/h1>/, "the same headline");
  assert.match(hero, /<SearchBox big \/>/);
  assert.doesNotMatch(hero, /<MascotGuide /, "Penny removed (2026-12-23)");
  // What left the page for good stays gone.
  assert.doesNotMatch(code(page), /HeroCards|HeroSparks|CreatorsBubble|SiteReviews|GameTiles|KitGrid|SealedHero\b|hero-band|AdSlot|GameMarquee/);
  for (const f of ["components/SideNav.tsx", "components/SealedHero.tsx", "components/HeroSparks.tsx", "components/home/HeroCards.tsx", "components/creators/CreatorsBubble.tsx", "components/home/Hero.tsx", "components/GameMarquee.tsx", "components/GameBar.tsx", "components/list/PageFan.tsx"])
    assert.ok(!existsSync(new URL(`../src/${f}`, import.meta.url)), `${f} is deleted, not hidden`);
  assert.equal(count(page, /<InlineAds/g), 1, "one ad block");
  assert.match(page, /export (async )?function generateMetadata|export const metadata/);
  assert.match(page, /export const revalidate = 21600;/);
});

test("the home page as a crawler reads it: one h1, every row's products in the HTML, valid JSON-LD, no ad in the server HTML", async () => {
  const html = await home();
  assert.equal(count(html, /<h1[ >]/g), 1, "one h1");
  assert.equal(text(/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html)?.[1] ?? ""), `${SITE.gameShort} Booster Box Prices`, "the same headline");
  const heroAt = html.indexOf('<section class="shop-window ');
  assert.ok(heroAt > 0);
  // The one exception: the Boxing Day band, 24-31 Dec (owner, 2026-12-25: "it should go at the top").
  const beforeHero = html.slice(0, heroAt).replace(/<script[\s\S]*?<\/script>/g, "").replace(/<section aria-label="(?:Boxing (?:Day|Week)|After-Christmas) deals" data-boxing-deals=""[\s\S]*?<\/section>/, "");
  assert.doesNotMatch(beforeHero, /<(a|img|h2|section)[ >]/, "nothing but structured data comes before the hero");
  const heroEnd = html.indexOf("</section>", heroAt);
  const hero = html.slice(heroAt, heroEnd);
  assert.match(hero, /role="search"/);
  assert.doesNotMatch(hero, /ebay\.[a-z.]+\/|rel="[^"]*sponsored|<canvas/i, "no ad in the hero");
  // The games: the biggest ones, then all of them, each a hub of the site.
  const games = html.slice(html.indexOf('class="game-tiles"'));
  const chips = [...games.slice(0, games.indexOf("</section>")).matchAll(/class="game-card-name" href="([^"]+)"|href="([^"]+)" class="game-card-name"/g)].map((m) => m[1] ?? m[2]);
  assert.ok(chips.length >= 4 && chips.length <= 12, `${chips.length} game cards`);
  for (const w of chips) assert.match(w, /^\/games\/[a-z0-9-]+$/, w);
  assert.match(html, /href="\/games"/, "every game is one tap away");
  // The rows: boxes and cases first (owner, 2026-12-18), each with its products in the HTML.
  for (const id of ["boxes-h", "deals-h"]) {
    const at = html.indexOf(`id="${id}"`);
    assert.ok(at > heroEnd, `${id} is a row under the hero`);
    const row = html.slice(at, html.indexOf("</section>", at));
    assert.ok(count(row, /href="\/card\/[a-z0-9-]+"/g) >= 1, `the ${id} row's products are in the HTML`);
  }
  // Every product link the quick view can open: the row cards and the window's shelves.
  assert.equal(count(html, /data-qv="[a-z0-9-]+"/g), count(html, /class="group pc-link"/g) + count(html, /class="ticket"/g));
  const h2 = [...html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/g)].map((m) => text(m[1])).map(outline);
  // ONE product row (owner, 2026-12-21): boxes and cases first (owner, 2026-12-18), then the best sellers it lacks.
  assert.equal(h2[0], "The most in-demand booster boxes and cases", "boxes and cases first (owner, 2026-12-18)");
  assert.ok(!h2.includes("What shoppers are buying"), "best sellers are merged into the one row");
  assert.ok(h2.includes("Pick your game"));
  assert.equal(h2.at(-1), "Frequently asked questions");
  assert.ok(h2.length <= 10, `${h2.length} headings`);
  // The guides: a row of their own after the two product rows (owner, 2026-12-20), no longer a folded line at the foot.
  assert.deepEqual(h2.slice(1, 3), ["Pick your game", "Buying guides and price analysis"], "the games, then the guides, right after the product row");
  assert.ok(h2.includes(LOOK_INSIDE), "the look inside Premium (owner, 2026-12-25)");
  assert.match(html, /data-home-guides=""[\s\S]*?href="\/blog\//, "the guides row links guides");
  assert.doesNotMatch(html, /<details class="fold"[^>]* open/, "folds start closed");
  assert.ok(count(html, /<details class="faq">/g) >= 2, "the questions open one by one");
  const docs = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]) as { "@type"?: string });
  const types = docs.map((d) => d["@type"]);
  for (const t of ["Organization", "WebSite", "ItemList", "FAQPage"]) assert.ok(types.includes(t), `${t} JSON-LD`);
  assert.doesNotMatch(html, /ebay\.[a-z.]+\/|ebayimg|rel="[^"]*sponsored/i, "no ad unit in the server HTML");
  assert.match(html, /<p class="sr-only">[\d,]+(<!-- -->)? products tracked<\/p>/);
});

test("list pages show their products first: the headline, one line, the filters, the grid, the one ad block, then the reading", () => {
  const type = src("app/sealed/[type]/page.tsx");
  const typeOrder = ["<Breadcrumbs", "<h1 ", '<nav aria-label="Product types"', "<FilterGrid", "<InlineAds"];
  let at = -1;
  for (const k of typeOrder) {
    const i = type.indexOf(k, at + 1);
    assert.ok(i > at, `type page: ${k} comes next`);
    at = i;
  }
  assert.equal(count(type, /<InlineAds/g), 1);
  assert.doesNotMatch(code(type), /Other sealed products/, "the types are the tabs under the headline, not a block under the grid");
  const set = src("app/sets/[slug]/page.tsx");
  const setOrder = ["<h1 ", "<SealedQuickBuy", "<TileGrid items={sealed} />", "<InlineAds", "<Folds", "<Fold "];
  at = -1;
  for (const k of setOrder) {
    const i = set.indexOf(k, at + 1);
    assert.ok(i > at, `set page: ${k} comes next`);
    at = i;
  }
  assert.equal(count(set, /<InlineAds/g), 1);
  const sealed = src("app/sealed/page.tsx");
  assert.ok(sealed.indexOf('<nav aria-label="Product types"') > sealed.indexOf("<h1 "), "the types are tabs under the headline");
  assert.ok(sealed.indexOf("<TileGrid") > sealed.indexOf('<nav aria-label="Product types"'));
  assert.equal(count(sealed, /<InlineAds/g), 1);
});

test("the product card: a photo, a name, one stock line and a price; a badge only for a real saving; still the quick view's link", () => {
  const two = products().slice(0, 2);
  assert.equal(two.length, 2);
  const grid = render(React.createElement(TileGrid, { items: two }));
  assert.match(grid, /^<div class="wall pc-grid">/);
  assert.equal(count(grid, /class="group pc-link"/g), 2);
  for (const p of two) assert.match(grid, new RegExp(`<a (?=[^>]*href="/card/${p.slug}")(?=[^>]*data-qv="${p.slug}")(?=[^>]*data-qv-name=")[^>]*>`), `${p.slug} opens the quick view`);
  assert.equal(count(grid, /class="pc-name"/g), 2);
  assert.equal(count(grid, /class="pc-stock /g), 2);
  assert.equal(count(grid, /class="pc-price"/g), 2);
  assert.equal(count(grid, /pc-badge/g), 0, "no badge without a saving");
  assert.match(render(React.createElement(TileGrid, { items: two, roomy: true })), /^<div class="wall pc-grid pc-grid-4">/);
  const d = deals(6).filter((x, i, all) => all.findIndex((y) => y.p.id === x.p.id) === i);
  if (d.length) {
    const dg = render(React.createElement(DealGrid, { items: d }));
    assert.equal(count(dg, /class="pc-badge"/g), d.length, "a deal carries its saving, once");
    assert.equal(count(dg, /class="pc-per">market /g), d.length, "and the market price it is measured against");
  }
  const tile = code(src("components/ProductTile.tsx"));
  assert.doesNotMatch(tile, /"use client"|card-surface|StockPill|pct\(|Compare /, "no frame, no pill, no 7-day figure, no cue");
  // The home shelf's cards are the same card, priced in the visitor's market, and carry only what a card draws.
  const shelf = src("components/home/SealedShelf.tsx");
  for (const k of ['className="group pc-link"', "data-qv={i.slug}", "pc-stock", "pc-price", "pc-badge"]) assert.ok(shelf.includes(k), `the shelf card: ${k}`);
  const item = /export interface HeroItem \{[\s\S]*?\n\}/.exec(src("lib/sealed-hero.ts"))?.[0] ?? "";
  assert.ok(item.length > 0);
  assert.doesNotMatch(item + (/export interface HeroPrice \{[\s\S]*?\n\}/.exec(src("lib/sealed-hero.ts"))?.[0] ?? ""), /\burl\b|\bebay\b/, "no link or eBay listing is sent that no card reads");
});

test("motion is CSS only, off for prefers-reduced-motion, and nothing is hidden until you scroll to it", () => {
  // The page engine's own stylesheet: every keyframe is a transform, so nothing moves in the layout and nothing starts invisible.
  for (const [, name, body] of shop.matchAll(/@keyframes ([a-z-]+) \{((?:[^{}]|\{[^{}]*\})*)\}/g)) {
    assert.doesNotMatch(body, /\b(width|height|margin|padding|top|left|right|bottom|font-size|opacity)\s*:/, `${name} moves transforms only`);
  }
  assert.doesNotMatch(css, /@keyframes (rise|reveal|drift-a|neo-marquee)\b/, "the old entrance and marquee motion is gone");
  assert.match(src("components/Header.tsx"), /<header className="hdr sticky top-0 /);
  // No animation library, no scroll listener, no observer for looks.
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { dependencies?: Record<string, string> };
  for (const dep of ["framer-motion", "motion", "gsap", "aos", "lottie-web", "animejs"]) assert.ok(!(dep in (pkg.dependencies ?? {})), `${dep} is not a dependency`);
  for (const f of ["components/home/Store.tsx", "components/home/ShopShelves.tsx", "components/Fold.tsx", "components/Tabs.tsx", "components/home/SealedShelf.tsx"]) assert.doesNotMatch(src(f), /IntersectionObserver|addEventListener\("scroll"|requestAnimationFrame/, f);
});

test("the page engine is one stylesheet of its own, on the site's tokens: no page draws a heading its own way (owner, 2026-12-28: \"its own flagship with its own engine\")", () => {
  assert.match(src("app/layout.tsx"), /styles\/shop\.css/);
  assert.match(shop, /\.page-h1 \{/);
  assert.match(shop, /\.sec-h2 \{/);
  for (const f of ["app/sealed/page.tsx", "app/sealed/[type]/page.tsx", "app/games/[slug]/page.tsx", "app/games/[slug]/[type]/page.tsx", "app/sets/page.tsx", "app/sets/[slug]/page.tsx", "app/preorders/page.tsx", "app/movers/page.tsx", "app/blog/page.tsx", "app/tools/page.tsx"])
    assert.match(src(f), /<h1[^>]*className="page-h1/, f);
});

test("a phone's page is as wide as the phone: a sideways scroller is its own containing block, and a list's column can shrink", () => {
  // A visually hidden label inside an unpositioned sideways scroller is not clipped by it and counts toward the page's width: the
  // ad block's made every page that carries it 962px wide on a 390px phone (measured 2026-11-13).
  assert.match(css, /:where\(\.scroller, \.overflow-x-auto, \.overflow-x-scroll\) \{\s*position: relative;\s*\}/);
  // A grid's own column is as wide as its longest unbroken line unless it is told it may shrink: the movers and the price report
  // were 674px wide on a phone for one long product name.
  assert.match(src("app/movers/page.tsx"), /<div className="grid grid-cols-1 gap-6 lg:grid-cols-2">/);
  assert.match(src("app/price-report/page.tsx"), /<section className="grid grid-cols-1 gap-6 lg:grid-cols-2">/);
});
