// Shared-link wrapper (2026-12-18): a pasted TCGplayer/eBay/Amazon link becomes a short link to OUR page, never the marketplace.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readSharedLink, withWrap, wrapPath, wrapSubToken, wrapTarget } from "../src/lib/link-wrap";

test("a TCGplayer product link is read to its id (our product id) and its words", () => {
  const l = readSharedLink("look https://www.tcgplayer.com/product/593355/pokemon-sv-prismatic-evolutions-elite-trainer-box?page=1&Language=English");
  assert.deepEqual(l, { kind: "tcgplayer", id: 593355, words: "pokemon sv prismatic evolutions elite trainer box" });
  assert.equal(wrapPath(l!, "discord"), "/l/593355?s=discord&w=pokemon+sv+prismatic+evolutions+elite+trainer+box");
  assert.equal(wrapPath(l!, "copy", "hub").startsWith("/l/593355?s=copy&f=hub&"), true);
});

test("eBay and Amazon links are read to words only (search), never kept as a marketplace URL", () => {
  assert.deepEqual(readSharedLink("https://www.ebay.com/itm/Foundations-Play-Booster-Box/1234567890"), { kind: "words", market: "eBay", words: "foundations play booster box" });
  assert.deepEqual(readSharedLink("https://www.ebay.com.au/sch/i.html?_nkw=destined+rivals+booster+box"), { kind: "words", market: "eBay", words: "destined rivals booster box" });
  assert.equal(readSharedLink("https://www.amazon.com/s?k=lorcana+gift+set")!.words, "lorcana gift set");
  assert.equal(readSharedLink("not a link"), null);
  assert.equal(readSharedLink("javascript:alert(1)"), null);
});

test("the short link lands on our product page when we carry it, else our search, always a path on this site", () => {
  const slugOf = (id: number) => (id === 593355 ? "prismatic-evolutions-elite-trainer-box" : null);
  const q = (s: string) => new URLSearchParams(s);
  assert.deepEqual(wrapTarget("593355", q("s=discord"), slugOf), { path: "/card/prismatic-evolutions-elite-trainer-box?utm_source=wrap&utm_medium=discord", matched: true });
  assert.deepEqual(wrapTarget("1", q("s=ig&w=umbreon ex"), slugOf), { path: "/search?q=umbreon+ex&utm_source=wrap&utm_medium=ig", matched: false });
  // An unknown surface is "other"; a ref that is not an id, or a hostile one, never leaves the site.
  assert.equal(wrapTarget("q", q("s=evil&w=x"), slugOf).path, "/search?q=x&utm_source=wrap&utm_medium=other");
  assert.equal(wrapTarget("//evil.com", q(""), slugOf).path, "/?utm_source=wrap&utm_medium=other");
  for (const r of ["https:evil.com", "..%2F..", "593355abc"]) assert.ok(wrapTarget(r, q("w=//evil.com"), slugOf).path.startsWith("/"));
});

test("a click a wrapped link brought carries its surface into the network sub id", () => {
  assert.equal(wrapSubToken("discord"), "wdiscord");
  assert.equal(wrapSubToken("nope"), null);
  const go = readFileSync("src/app/go/route.ts", "utf8");
  assert.match(go, /withWrap\(subId\(market, page, pid\), wrapSubToken\(u\.searchParams\.get\("w"\)\)\)/);
  assert.equal(withWrap("tcgprices-us-card-1", "wdiscord"), "tcgprices-us-card-1-wdiscord");
  const long = withWrap("x".repeat(60), "wreddit");
  assert.equal(long.length, 60);
  assert.ok(long.endsWith("-wreddit"));
  assert.equal(withWrap("a-b", null), "a-b");
});

test("the /l route never redirects off-site and is never a marketplace link", () => {
  const src = readFileSync("src/app/l/[ref]/route.ts", "utf8");
  assert.match(src, /new URL\(path, u\.origin\)/);
  assert.doesNotMatch(src, /tagged\(|tcgplayerAffiliateUrl|ebayAffiliateUrl/);
});
