import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AD_CASE_MAX, adKind, gameLineup, siteLineup, type AdItem } from "../src/lib/ad-lineup";
import { adGameOrder, setOfClick, type Pace } from "../src/lib/ad-games";
import { adGames, pageAds, sealedRailAds, takeoverPool, homeAds } from "../src/lib/card-ads";
import { SITE } from "../src/site.config";
import { products, sets } from "../src/lib/data";

// Owner, 2026-12-31: "Cases first as well. Big ticket items ... improve tcgprices ads strategy pls with the popular games and Gundam which sold a lot".
const it = (line: string, set: string, name: string, pop = 0, cents = 90_000): AdItem => ({ line, set, name, pop, cents });
const id = (x: AdItem) => x;

test("a case is told from a box, a counter display and a pack by its name", () => {
  assert.deepEqual(adKind("Stardust Trails Booster Box Case"), { tier: "case", main: true });
  assert.deepEqual(adKind("Star Trek - Collector Booster Display Case"), { tier: "case", main: true });
  assert.deepEqual(adKind("Star Trek - Bundle Case"), { tier: "case", main: false });
  assert.deepEqual(adKind("Origins - Booster Display"), { tier: "box", main: true });
  assert.equal(adKind("Black Bolt Mini Tin Display"), null);
  assert.equal(adKind("Black Bolt Booster Pack"), null);
});

test("each game takes a turn, three cases to a box, and one hot set never fills the ads", () => {
  const all = ["a", "b", "c", "d"].flatMap((g) => [it(g, `${g}1`, "X Booster Box", 9), it(g, `${g}1`, "X Booster Box Case", 9), it(g, `${g}1`, "X Elite Trainer Box Case", 99), it(g, `${g}2`, "Y Booster Box Case", 1)]);
  const out = siteLineup(all, id, ["a", "b", "c", "d"], 8);
  assert.deepEqual(out.map((x) => x.line).join(""), "abcdabcd");
  assert.deepEqual(out.map((x) => adKind(x.name)!.tier), ["case", "case", "case", "box", "box", "box", "box", "case"]);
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
  for (const list of [SITE.adGames!, adGames()]) {
    assert.equal(list.length, 6);
    assert.ok(list.indexOf("gun") >= 0 && list.indexOf("gun") <= 2, "Gundam, and with its case (owner)");
    for (const g of list) assert.ok(known.has(g), g);
  }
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

// Owner, 2027-01-01: "we should be like running ads based on, where, demand is running and people are buying stuff".
test("the ads' games follow buy clicks: a game that heats up moves up, Gundam stays in the first three", () => {
  const now = Date.parse("2027-01-02T00:00:00Z");
  const fallback = ["x", "y"];
  const games: Record<string, Pace> = { pkm: [5216, 1249], mtg: [2914, 963], op: [1859, 699], rb: [1982, 633], gun: [221, 63], lor: [228, 67], ygo: [55, 27], cp: [163, 25] };
  const own: Record<string, Pace> = { pkm: [134, 25], mtg: [39, 5], op: [29, 6], ygo: [27, 1], rb: [8, 1], gun: [2, 2], cp: [4, 0], lor: [4, 0], sor: [999, 999] };
  const at = (g: typeof games, asOf = "2027-01-01T20:00:00Z") => adGameOrder({ network: { asOf, games: g }, own, fallback, now });
  const today = at(games);
  assert.deepEqual(today, ["pkm", "mtg", "gun", "rb", "op", "ygo"]);
  assert.deepEqual(at({ ...games, rb: [5000, 4000] }).slice(0, 2), ["pkm", "rb"], "a release week on the single-game site moves its game up");
  assert.equal(adGameOrder({ network: { asOf: "2027-01-01T20:00:00Z", games: { ...games, rb: [5000, 4000] } }, own: { ...own, rb: [150, 100] }, fallback, now })[0], "rb", "and first once visitors here buy it too");
  assert.equal(at({ ...games, gun: [9000, 6000] })[1], "gun", "Gundam moves up like any other; it is only kept from falling");
  assert.deepEqual(at(games, "2026-12-20T00:00:00Z"), fallback, "old numbers decide nothing");
  assert.deepEqual(at({ pkm: [20, 5], mtg: [3, 1] }), fallback, "nor do a handful of clicks");
  assert.deepEqual(adGameOrder({ network: null, own, fallback, now }), fallback);
  const yml = readFileSync(".github/workflows/refresh-prices.yml", "utf8");
  assert.ok(yml.indexOf("scripts/ad-demand.ts") > 0 && yml.indexOf("scripts/ad-demand.ts") < yml.indexOf("git add data\n"), "written before the data commit");
});

test("inside a game the set people buy on our single-game site leads, and a click is put with the right set", () => {
  const a = { ...it("a", "1", "A Booster Box Case", 900), setPop: 0 };
  const b = { ...it("a", "2", "B Booster Box Case", 300), setPop: 2000 };
  assert.deepEqual(gameLineup([a, b], id, 2).map((x) => x.set), ["2", "1"]);
  const sets = [{ id: 1, name: "Origins", code: "OGN" }, { id: 2, name: "Origins: Proving Grounds", code: "OGS" }, { id: 3, name: "OP18: The Dominance of God", code: "OP18" }, { id: 4, name: "Star Trek", code: "TRK" }, { id: 5, name: "ST-37: Starter Deck 37", code: "ST-37" }];
  const at = (key: string, codes = true) => setOfClick(key, { products: new Map([["odd-name", 2]]), sets, codes });
  assert.equal(at("odd-name"), 2);
  assert.equal(at("ogn-booster-box"), 1);
  assert.equal(at("monkey-d-luffy-op18-118"), 3);
  assert.equal(at("some-deck-st37-001"), 5);
  assert.equal(at("star-trek-play-booster-box", false), 4);
  assert.equal(at("origins-proving-grounds-box"), 2, "the longest name");
  assert.equal(at("ogn-booster-box", false), null);
  assert.equal(at("star-treks"), null);
});
