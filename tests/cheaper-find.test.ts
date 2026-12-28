// "We found this cheaper" (lib/cheaper-find.ts, owner 2026-12-28): a real listing clearly under the cheapest shop, or nothing.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CHEAPER, cheaperNote, cheaperOf, findIsFresh, findLine, orderFinds, withFinds, type CheaperRow } from "../src/lib/cheaper-find";

const AT = "2026-12-28T06:00:00.000Z";
const NOW = Date.parse("2026-12-28T12:00:00.000Z");
const P = { slug: "x-booster-box", name: "X Booster Box", imageUrl: null, currency: "USD" };
const row = (kind: CheaperRow["kind"], cents: number, postageCents: number | null = null): CheaperRow => ({ kind, name: kind === "shop" ? `Shop ${cents}` : kind, cents, postageCents, url: "https://x.example/1", checkedAt: AT });
const shops = [row("shop", 21000), row("shop", 20000)];

test("an eBay listing clearly under the cheapest shop is a find, stated postage counted", () => {
  const f = cheaperOf([...shops, row("ebay", 16500, 500)], P)!;
  assert.deepEqual([f.venue, f.totalCents, f.postageCents, f.shopCents, f.shopName, f.savePct], ["ebay", 17000, 500, 20000, "Shop 20000", 15]);
  assert.equal(cheaperNote(f), "15% under the cheapest shop, postage included");
});

test("nothing is said for a small gap, one shop alone, or a price no shop comes near", () => {
  assert.equal(cheaperOf([...shops, row("ebay", 18500, 0)], P), null, "under 10%");
  assert.equal(cheaperOf([...shops, row("ebay", 16500, 2000)], P), null, "postage eats the saving");
  assert.equal(cheaperOf([row("shop", 20000), row("ebay", 16500, 0)], P), null, "one shop is no yardstick");
  assert.equal(cheaperOf([...shops, row("ebay", 15000, 0)], P), null, "under 75% of the median is another product");
  assert.equal(cheaperOf([row("shop", 900), row("shop", 950), row("ebay", 750, 0)], P), null, "a saving of pennies");
});

test("an eBay listing that hides its postage is never cheaper; TCGplayer's price says before postage", () => {
  assert.equal(cheaperOf([...shops, row("ebay", 16000)], P), null);
  assert.equal(cheaperNote(cheaperOf([...shops, row("tcgplayer", 16500)], P)!), "17% under the cheapest shop, before postage");
});

test("eBay must beat TCGplayer as well; TCGplayer can be the find itself", () => {
  assert.equal(cheaperOf([...shops, row("tcgplayer", 16000), row("ebay", 16500, 0)], P)?.venue, "tcgplayer");
  assert.equal(cheaperOf([...shops, row("tcgplayer", 16500), row("ebay", 16000, 0)], P)?.venue, "ebay");
});

test("what this visitor opened comes first, then its sets, then the largest savings; never this page's product, never an old read", () => {
  const f = cheaperOf([...shops, row("ebay", 17000, 0)], P)!;
  const at = (slug: string, savePct: number, checkedAt = AT) => ({ ...f, slug, savePct, checkedAt });
  const old = new Date(NOW - CHEAPER.MAX_AGE_MS - 1).toISOString();
  assert.equal(findIsFresh({ checkedAt: old }, NOW), false);
  const list = [at("perfect-order-bundle", 30), at("surging-sparks-bundle", 12), at("surging-sparks-booster-box", 11), at("evolving-skies-booster-box", 40), at("obsidian-flames-case", 50, old)];
  const got = orderFinds(list, ["surging-sparks-booster-box"], "/card/perfect-order-bundle", NOW);
  assert.deepEqual(got.map((x) => [x.slug, x.why]), [["surging-sparks-booster-box", "opened"], ["surging-sparks-bundle", "set"], ["evolving-skies-booster-box", "popular"]]);
});

test("the request names a market and nothing the visitor opened (/privacy)", () => {
  const src = readFileSync("src/lib/cheaper-find.ts", "utf8");
  assert.deepEqual(src.match(/fetch\([^)]*\)/g), ["fetch(`/api/cheaper?m=${market}`)"]);
});

test("the panel opens with this visitor's finds, its usual suggestions after them, nothing twice", () => {
  const find = (slug: string, savePct: number) => ({ ...cheaperOf([...shops, row("ebay", 16500, 0)], P)!, slug, savePct, imageUrl: "https://x.example/a.jpg", href: `https://e.example/${slug}` });
  const finds = [find("a-box", 40), find("b-box", 30), find("c-box", 20), find("surging-sparks-booster-box", 12)];
  const rest = [{ key: "a-box", href: "t1" }, { key: "ebay-9", href: "https://e.example/b-box" }, { key: "z-box", href: "t2" }];
  const tile = (f: { slug: string; href: string }) => ({ key: f.slug, href: f.href });
  const got = withFinds(orderFinds(finds, ["surging-sparks-booster-box"], "/", NOW), rest, tile);
  assert.deepEqual(got.items.map((t) => t.key), ["surging-sparks-booster-box", "a-box", "b-box", "z-box"]);
  assert.equal(got.lead, "What you viewed, for less");
  assert.equal(withFinds(orderFinds(finds, [], "/", NOW), rest, tile).lead, "Found under the shops' prices", "never claims a reason it does not have");
  assert.deepEqual(withFinds([], rest, tile), { items: rest });
  assert.deepEqual(findLine({ savePct: 15, postageCents: 0 }), { note: "15% under shops", ship: "shipped" });
  assert.equal(findLine({ savePct: 15, postageCents: null }).ship, "+ shipping");
});
