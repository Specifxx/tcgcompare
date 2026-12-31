import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AD_CASE_MAX, adKind, gameLineup, siteLineup, type AdItem } from "../src/lib/ad-lineup";
import { pageAds, sealedRailAds, takeoverPool, homeAds } from "../src/lib/card-ads";
import { SITE } from "../src/site.config";
import { products, sets } from "../src/lib/data";

// Owner, 2026-12-31: "Cases first as well. Big ticket items ... improve tcgprices ads strategy pls with the popular games and Gundam which sold a lot".
const it = (line: string, set: string, name: string, pop = 0, cents = 50_000): AdItem => ({ line, set, name, pop, cents });
const id = (x: AdItem) => x;

test("a case is told from a box, a counter display and a pack by its name", () => {
  assert.deepEqual(adKind("Stardust Trails Booster Box Case"), { tier: "case", main: true });
  assert.deepEqual(adKind("Star Trek - Collector Booster Display Case"), { tier: "case", main: true });
  assert.deepEqual(adKind("Star Trek - Bundle Case"), { tier: "case", main: false });
  assert.deepEqual(adKind("Origins - Booster Display"), { tier: "box", main: true });
  assert.equal(adKind("Black Bolt Mini Tin Display"), null);
  assert.equal(adKind("Black Bolt Booster Pack"), null);
});

test("each game takes a turn, cases and boxes in pairs, and one hot set never fills the ads", () => {
  const all = ["a", "b", "c", "d"].flatMap((g) => [it(g, `${g}1`, "X Booster Box", 9), it(g, `${g}1`, "X Booster Box Case", 9), it(g, `${g}1`, "X Elite Trainer Box Case", 99), it(g, `${g}2`, "Y Booster Box Case", 1)]);
  const out = siteLineup(all, id, ["a", "b", "c", "d"], 8);
  assert.deepEqual(out.map((x) => x.line).join(""), "abcdabcd");
  assert.deepEqual(out.map((x) => adKind(x.name)!.tier), ["case", "case", "box", "box", "box", "box", "case", "case"]);
  assert.deepEqual(siteLineup(all, id, ["a"], 3).map((x) => x.set), ["a1", "a1", "a2"], "the next case comes from another set");
  assert.deepEqual(siteLineup(all, id, [], 8), []);
});

test("a game's own line-up: two cases, two boxes; a set's page starts with that set; a case over the ceiling waits", () => {
  const g = [it("a", "1", "A Booster Box Case", 9, AD_CASE_MAX + 1), it("a", "1", "A Booster Box", 9), it("a", "2", "B Booster Box Case", 5), it("a", "2", "B Booster Box", 5), it("a", "3", "C Booster Box Case", 1), it("a", "3", "C Booster Pack", 1)];
  assert.deepEqual(gameLineup(g, id, 9).map((x) => x.name), ["B Booster Box Case", "C Booster Box Case", "A Booster Box", "B Booster Box", "A Booster Box Case", "C Booster Pack"]);
  assert.deepEqual(gameLineup(g, id, 3, "3").map((x) => x.name), ["C Booster Box Case", "B Booster Box Case", "A Booster Box Case"]);
});

test("today's data: every advertised game is on the site and in the ads, cases among the first tiles", () => {
  const known = new Set((SITE.lines ?? []).map((l) => l.id));
  assert.ok(SITE.adGames!.includes("gun"), "Gundam (owner)");
  for (const g of SITE.adGames!) assert.ok(known.has(g), g);
  const rail = sealedRailAds(10).tcgplayer;
  assert.equal(new Set(rail.slice(0, 6).map((t) => t.line)).size, 6, "six games in the first six");
  assert.ok(rail.slice(0, 4).filter((t) => adKind(t.name)?.tier === "case").length >= 2);
  assert.ok(rail.every((t) => adKind(t.name)), "cases and booster boxes only");
  assert.ok(homeAds().tcg.some((t) => adKind(t.name)?.tier === "case"));
});

test("a game's pages, a set's page and a product's page show that game only, and never the product the page is about", () => {
  const p = pageAds({ line: "gun" })!;
  assert.ok(p.own.length >= 5 && p.own.every((t) => t.line === "gun"));
  assert.equal(adKind(p.own[0].name)?.tier, "case");
  const set = sets().find((s) => s.line === "gun" && s.id === p.own[0].setId)!;
  const own = pageAds({ setId: set.id, skip: p.own[0].id })!;
  assert.ok(own.own.every((t) => t.line === "gun" && t.id !== p.own[0].id));
  assert.equal(pageAds({ line: null }), undefined);
  const layout = readFileSync("src/app/layout.tsx", "utf8");
  assert.ok(layout.indexOf("<GutterAds") < layout.indexOf("</PhoneTcgProvider>"), "the rails read the page's own tiles");
  assert.match(readFileSync("src/app/card/[slug]/page.tsx", "utf8"), /<PageRailAds \{\.\.\.pageAds\(\{ setId: p\.setId, skip: p\.id \}\)\}/);
});

test("the leaderboard and Suggested for you start a game's list with its cases", () => {
  const link = (o: { url: string }) => o.url;
  const tcg = takeoverPool("US", link, { game: true, line: SITE.lines!.find((l) => l.id === "gun")!.slug }).tcg;
  assert.equal(tcg[0].from, "game");
  assert.equal(adKind(tcg[0].name)?.tier, "case");
  const inSet = takeoverPool("US", link, { game: true, set: "stardust-trails" });
  for (const t of [...inSet.ebay.slice(0, 3), ...inSet.tcg.slice(0, 3)]) assert.ok(adKind(t.name), `${t.name}: no pack in the leaderboard's three places`);
  const line = new Map(sets().map((s) => [s.id, s.line]));
  const byId = new Map(products().map((p) => [p.id, line.get(p.setId)]));
  assert.ok(tcg.filter((t) => t.from === "game").every((t) => byId.get(Number(t.key.slice(1))) === "gun"));
});

test("a case is tagged on its photo wherever names are cut short", () => {
  for (const f of ["TitleAds", "GutterAds", "Leaderboard", "home/HomeAds"]) assert.match(readFileSync(`src/components/${f}.tsx`, "utf8"), /<CaseTag name=\{t\.name\} \/>/, f);
});
