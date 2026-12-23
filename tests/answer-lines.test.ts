// The first line under a page's heading (lib/answer-lines.ts, components/AnswerLine.tsx; owner, 2026-12-22, AEO). Free ChatGPT answers
// from the title and about 200 characters from the heading on, so the price, the store, the day and our name stand there, and only real ones.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AnswerLine, AnswerParts } from "@/components/AnswerLine";
import { byMarket, dayOf, dealAnswer, gameAnswer, hotAnswer, lowest, moversAnswer, nearLowest, plainBox, preordersAnswer, productAnswer, restocksAnswer, saleAnswer, setAnswer, singlesGameAnswer, singlesHomeAnswer, singlesSetAnswer, singleStoreAnswer, wantedAnswer, withoutSet, type AnswerProduct, type SetInput, type WantedBox } from "@/lib/answer-lines";
import { partsText } from "@/lib/answer-parts";
import type { HubItem } from "@/lib/hub-snippet";
import { movers, priceOf } from "@/lib/data";
import { dealLine, homeLine, moversLine, restocksLine, saleDeals, saleLine, typeLine } from "@/lib/home-line";
import { sealedHubs } from "@/lib/hubs";
import { saleDealRows } from "@/lib/sale-deals-data";
import { CURRENCY, type Market, type Offer } from "@/lib/site-types";

(globalThis as Record<string, unknown>).React = React; // the components' JSX, under tsx's classic runtime
const DAY = "21 December 2026";
const o = (source: string, cents: number, market: Market = "US", extra: Partial<Offer> = {}): Offer => ({ source, market, currency: CURRENCY[market], cents, inStock: true, url: "", title: "", ...extra });
const names: Record<string, string> = { a: "Shop A ", b: "Shop B", c: "Shop C", tcgplayer: "TCGplayer", ebay: "eBay" };
const storeName = (x: Offer) => names[x.source] ?? x.source;
const p = (sealedType: string, offers: Offer[], name = `Star Trek - ${sealedType}`, tcgCents: number | null = 9999): AnswerProduct => ({ name, sealedType, tcgCents, offers });
const set = (products: AnswerProduct[], extra: Partial<SetInput> = {}): SetInput => ({ phrase: "MTG Star Trek", set: "Star Trek", heading: "Magic Star Trek booster box & sealed prices", upcoming: false, products, day: DAY, storeName, ...extra });
/** Paid and marketplace rows, a stale one, a sold-out one and a pre-order: none may ever set a line's price. */
const NEVER = [o("tcgplayer", 100), o("ebay", 90), o("amazon", 80), o("c", 70, "US", { stale: true }), o("c", 60, "US", { inStock: false }), o("c", 50, "US", { preorder: true })];

test("a set page opens with the cheapest of what people ask for, each with its store, and who checked on which day", () => {
  const products = [p("Booster Pack", [o("a", 499)]), p("Booster Box", [...NEVER, o("a", 12999), o("b", 10495)], "Star Trek - Play Booster Display"), p("Booster Box", [o("a", 9900)], "Star Trek - Collector Booster Display"), p("Bundle", [o("a", 3499)])];
  assert.equal(partsText(setAnswer(set(products), "US")), "Cheapest MTG Star Trek prices in US stores, checked by TCG Prices on 21 December 2026: Play Booster Display US$104.95 at Shop B, Bundle US$34.99 at Shop A.");
  // One of a type needs no name of its own; a check day we could not read is never guessed.
  assert.equal(partsText(setAnswer(set([products[1]], { day: null }), "US")), "Cheapest MTG Star Trek prices in US stores, checked by TCG Prices today: Booster Box US$104.95 at Shop B.");
});

test("each market reads its own stores in its own currency, and one with none says so with TCGplayer's market price", () => {
  const products = [p("Booster Box", [o("a", 10495), o("b", 11900, "UK"), o("b", 5000, "AU", { currency: "USD" })])];
  const lines = byMarket((m) => setAnswer(set(products), m));
  assert.match(partsText(lines.UK!), /^Cheapest MTG Star Trek prices in UK stores, .*: Booster Box £119\.00 at Shop B\.$/);
  // An Australian row priced in US dollars is not an Australian price.
  assert.equal(partsText(lines.AU!), "TCGplayer's market price for MTG Star Trek on 21 December 2026: Booster Box US$99.99. No Australian store TCG Prices checks has any of it in stock.");
  assert.equal(partsText(setAnswer(set([p("Booster Box", [], undefined, null)]), "SG")), "TCG Prices found no Singapore store with MTG Star Trek in stock on 21 December 2026.");
});

test("a long set name is left to the heading, so the price stays inside the 200 characters an index keeps", () => {
  const name = "Commander: Marvel: Darkhold Destiny";
  const line = (offers: Offer[], phrase = `MTG ${name}`) => partsText(setAnswer(set([p("Commander Deck", offers)], { phrase, set: name, heading: `${phrase} booster box & sealed prices` }), "US"));
  assert.equal(line([o("a", 6495)]), "Cheapest prices in US stores, checked by TCG Prices on 21 December 2026: Commander Deck US$64.95 at Shop A.");
  assert.equal(line([], `Magic: The Gathering ${name} Commander Decks`), "TCGplayer's market price on 21 December 2026: Commander Deck US$99.99. No US store TCG Prices checks has any of it in stock.");
  for (const n of [10, 40, 50, 60, 70])
    for (const offers of [[o("a", 6495)], []]) assert.match(`${"x".repeat(n)} booster box & sealed prices ${line(offers, "x".repeat(n))}`.slice(0, 200), /US\$\d/, `${n} characters`);
});

test("a release still to come opens with its pre-orders, and the hub with the three most stores take orders for", () => {
  const pre = (cents: number, sources: string[]) => sources.map((s) => o(s, cents, "US", { preorder: true }));
  const release = (phrase: string, cents: number, sources: string[]) => set([p("Booster Box", pre(cents, sources))], { phrase, upcoming: true });
  assert.equal(partsText(setAnswer(release("Riftbound Legacy", 12999, ["a"]), "US")), "Cheapest Riftbound Legacy pre-orders in US stores, checked by TCG Prices on 21 December 2026: Booster Box US$129.99 at Shop A.");
  assert.match(partsText(setAnswer(release("Riftbound Legacy", 12999, []), "US")), /: Booster Box US\$99\.99\. No US store TCG Prices checks has any of it open for pre-order\.$/);
  const hub = preordersAnswer([release("Small Set", 1000, ["a"]), release("Set Two", 2000, ["a", "b"]), release("Set Three", 3000, ["a", "b", "c"]), release("Set Four", 4000, ["a", "b"]), release("Set Five", 5000, [])], "US");
  assert.equal(partsText(hub), "Cheapest booster box pre-orders in US stores, checked by TCG Prices on 21 December 2026: Set Three US$30.00, Set Two US$20.00, Set Four US$40.00.");
  assert.deepEqual(preordersAnswer([], "US"), []);
});

test("a product keeps its full name when its set's name is not a clean start", () => {
  assert.equal(withoutSet("Star Trek - Play Booster Display", "Star Trek"), "Play Booster Display");
  assert.equal(withoutSet("Disney Lorcana: Into the Inkdark Booster Box", "Into the Inkdark"), "Booster Box");
  assert.equal(withoutSet("Forbidden Door 2: NJPW Trial Deck", "Forbidden Door"), "Forbidden Door 2: NJPW Trial Deck");
  assert.equal(withoutSet("Promotion Pack (Ignition of X Box Promotion Pack)", "Ignition of X"), "Promotion Pack (Ignition of X Box Promotion Pack)");
  assert.equal(withoutSet("Star Trek", "Star Trek"), "Star Trek");
});

test("the set's booster box is the plain one, never the Collector box listed first", () => {
  const products = [p("Booster Box", [], "Star Trek - Collector Booster Display", 42002), p("Booster Box", [], "Star Trek - Play Booster Display", 12161), p("Case", [], undefined, 100)];
  assert.equal(plainBox(products, "Star Trek")?.tcgCents, 12161);
  assert.equal(plainBox([products[2]], "Star Trek"), null);
});

test("a game's page opens with its cheapest booster box in stock and how many there are; a type's page with that type", () => {
  const item = (name: string, sealedType: string, best: Offer[], extra: Partial<HubItem> = {}): HubItem => ({ name, sealedType, releasedOn: "2026-03-27", upcoming: false, tcgCents: 14999, best, ...extra });
  const items = [
    item("Perfect Order Booster Box", "Booster Box", [...NEVER, o("a", 12294)]),
    item("Evolving Skies Booster Box", "Booster Box", [o("b", 75000)]),
    item("Next Set Booster Box", "Booster Box", [o("a", 100)], { upcoming: true, releasedOn: "2027-02-06" }),
    item("Kingambit Case", "Case", [], { tcgCents: 116000 }),
    item("Tin", "Tin", [o("a", 999)]),
  ];
  const input = { short: "Pokémon", items, day: DAY, today: "2026-12-22", storeName };
  assert.equal(partsText(gameAnswer(input, "US")), "Cheapest Pokémon booster box in stock in US stores, checked by TCG Prices on 21 December 2026: Perfect Order Booster Box, US$122.94 at Shop A. 2 are in stock, up to US$750.00.");
  assert.equal(partsText(gameAnswer({ ...input, type: "Tin" }, "US")), "Cheapest Pokémon tin in stock in US stores, checked by TCG Prices on 21 December 2026: Tin, US$9.99 at Shop A.");
  assert.equal(partsText(gameAnswer({ ...input, type: "Case" }, "UK")), "TCG Prices found no Pokémon case in stock at a store in the UK on 21 December 2026. TCGplayer's market price for the newest, Kingambit Case: US$1,160.");
  assert.deepEqual(gameAnswer({ ...input, items: [] }, "US"), []);
  assert.match(partsText(gameAnswer({ ...input, short: "Lorcana", type: "Illumineer's Trove", items: [item("Azurite Sea Trove", "Illumineer's Trove", [o("a", 4499)])] }, "US")), /^Cheapest Lorcana Illumineer's Trove in stock/);
});

test("a product page opens with the cheapest store that can send it now, else says where it can be had", () => {
  const base = { name: "Perfect Order Booster Box", upcoming: false, day: DAY, dayRead: () => null, storeName };
  const line = (offers: Offer[], market: Market = "US", extra: Partial<Parameters<typeof productAnswer>[0]> = {}) => partsText(productAnswer({ ...base, offers, ...extra }, market));
  const others = NEVER.filter((x) => x.source !== "tcgplayer");
  const said = "Cheapest in-stock price for Perfect Order Booster Box in US stores, checked by TCG Prices on 21 December 2026: US$122.94 at Shop B";
  assert.equal(line([...others, o("tcgplayer", 12999), o("a", 12999), o("b", 12294)]), `${said}, before shipping.`);
  // TCGplayer asks less, and the table below calls that row the best price: the line gives it too, as TCGplayer's. A sold-out row is no price.
  assert.equal(line([...others, o("tcgplayer", 11900), o("a", 12999), o("b", 12294)]), `${said} (US$119.00 on TCGplayer), before shipping.`);
  assert.equal(line([o("tcgplayer", 11900, "US", { inStock: false, stale: true }), o("b", 12294)]), `${said}, before shipping.`);
  // The day that store was read, when it is known.
  assert.match(line([o("a", 12999)], "US", { dayRead: () => "20 December 2026" }), /checked by TCG Prices on 20 December 2026/);
  assert.match(line([o("a", 12999, "US", { preorder: true })]), /^Cheapest pre-order price for /);
  assert.equal(line([o("b", 15000, "CA")]), "TCG Prices found no US store with Perfect Order Booster Box in stock on 21 December 2026. In Canada: C$150.00 at Shop B.");
  assert.equal(line([o("ebay", 100)]), "TCG Prices found no store with Perfect Order Booster Box in stock on 21 December 2026, only marketplace sellers.");
  assert.equal(line([], "US", { upcoming: true }), "TCG Prices found no store with Perfect Order Booster Box open for pre-order on 21 December 2026.");
});

test("with no store in the US, TCGplayer's price is the page's answer; no other market borrows it", () => {
  const base = { name: "Kingambit Case", upcoming: false, day: DAY, dayRead: () => null, storeName };
  const line = (offers: Offer[], market: Market = "US", upcoming = false) => partsText(productAnswer({ ...base, offers, upcoming }, market));
  const said = "Kingambit Case on TCGplayer, checked by TCG Prices on 21 December 2026: US$1,160, before shipping. No US store we check has it";
  assert.equal(line([o("ebay", 90000), o("tcgplayer", 116000)]), `${said} in stock.`);
  assert.equal(line([o("tcgplayer", 116000), o("b", 150000, "CA")]), `${said} in stock. In Canada: C$1,500 at Shop B.`);
  assert.equal(line([o("tcgplayer", 116000, "US", { preorder: true })], "US", true), `${said} open for pre-order.`);
  assert.equal(line([o("tcgplayer", 116000)], "UK"), "TCG Prices found no store with Kingambit Case in stock on 21 December 2026, only marketplace sellers.");
  assert.equal(line([o("tcgplayer", 116000), o("a", 120000)], "UK"), "TCG Prices found no UK store with Kingambit Case in stock on 21 December 2026. In the US: US$1,200 at Shop A.");
});

test("a long name is left to the heading, so the price stays inside the 200 characters an index keeps", () => {
  const line = (name: string, offers: Offer[]) => partsText(productAnswer({ name, upcoming: false, offers, day: DAY, dayRead: () => null, storeName }, "US"));
  const long = "Modern Horizons 3 Commander Deck - Graveyard Overdrive (Collector's Edition)";
  assert.equal(line(long, [o("a", 15400)]), "Cheapest in-stock price in US stores, checked by TCG Prices on 21 December 2026: US$154.00 at Shop A, before shipping.");
  assert.equal(line(long, [o("tcgplayer", 15400)]), "On TCGplayer, checked by TCG Prices on 21 December 2026: US$154.00, before shipping. No US store we check has it in stock.");
  for (const name of [long, "Tin", "x".repeat(48), "x".repeat(49), "x".repeat(50), "x".repeat(60), "x".repeat(100)])
    for (const offers of [[o("a", 15400)], [o("tcgplayer", 15400)]]) assert.match(`${name} price ${line(name, offers)}`.slice(0, 200), /US\$154\.00/, `${name.length} characters`);
});

test("the singles pages open with the most valuable card at TCGplayer's market price, named as that", () => {
  const card = { game: "Pokémon", set: "EX Holon Phantoms", top: { name: "Mewtwo Star", cents: 920000 }, over20: 86, cards: 111, day: DAY };
  assert.equal(partsText(singlesSetAnswer(card)), "Most valuable Pokémon EX Holon Phantoms card on 21 December 2026: Mewtwo Star, US$9,200 at TCGplayer's market price. 86 of its 111 cards are worth US$20 or more.");
  assert.equal(partsText(singlesSetAnswer({ ...card, top: null })), "TCG Prices lists all 111 Pokémon cards in EX Holon Phantoms. TCGplayer has no recent sale of any on 21 December 2026.");
  const game = { game: "Pokémon", top: { ...card.top, set: card.set }, cards: 28847, sets: 217, day: DAY };
  assert.equal(partsText(singlesGameAnswer(game)), "Most valuable Pokémon card on 21 December 2026: Mewtwo Star (EX Holon Phantoms), US$9,200 at TCGplayer's market price. 28,847 cards in 217 sets, priced every day.");
  assert.equal(partsText(singlesGameAnswer({ ...game, top: null, sets: 1 })), "TCG Prices lists Pokémon prices for 28,847 cards in 1 set, at TCGplayer's market price on 21 December 2026.");
  assert.equal(partsText(singleStoreAnswer({ name: "Mewtwo Star", offers: [...NEVER, o("a", 900000), o("b", 890000)], day: DAY, storeName })), "Cheapest Near Mint Mewtwo Star at a US store on 21 December 2026: US$8,900 at Shop B, one of 2 with it in stock.");
  assert.deepEqual(singleStoreAnswer({ name: "Mewtwo Star", offers: NEVER, day: DAY, storeName }), []);
});

const box = (phrase: string, label: string, ...offers: Offer[]): WantedBox => ({ phrase, label, offers });
const wanted = (games: WantedBox[][], market: Market = "US", day: string | null = DAY) => partsText(byMarket((m) => wantedAnswer(games, m, day, storeName))[market] ?? []);

test("the home page opens with the box people open most in each of three games, never one nobody has in stock", () => {
  const magic = [box("MTG Star Trek", "Collector Booster Display", o("a", 36999)), box("MTG Star Trek", "Play Booster Display", o("b", 10995), o("a", 10495)), box("MTG Edge of Eternities", "Play Booster Display", o("a", 18500))];
  // A pre-order listing, in stock or not, is no box to have today: the next shop's price stands.
  const pokemon = [box("Pokémon Delta Reign", "Booster Box", o("b", 13900, "US", { preorder: true }), o("b", 13000, "US", { preorder: true, inStock: false }), o("a", 14999))];
  const games = [magic, pokemon, [box("Godzilla Overlord Zero", "Booster Box", ...NEVER)], [box("One Piece The Dominance of God (OP18)", "Booster Box", o("a", 14999))], [box("Riftbound Radiance", "Booster Display", o("a", 8495))]];
  assert.equal(wanted(games), "Cheapest in US stores, checked by TCG Prices on 21 December 2026: MTG Star Trek Play Booster Display US$104.95, Pokémon Delta Reign Booster Box US$149.99, One Piece The Dominance of God (OP18) Booster Box US$149.99.");
  assert.equal(wanted(games, "UK"), "", "a market with no box in stock says nothing, it borrows no other market's");
});

test("where there is one product to name, its store is named too", () => {
  const radiance = [box("Riftbound Radiance", "Booster Display", o("a", 8495))];
  const said = "Cheapest Riftbound Radiance Booster Display in US stores, checked by TCG Prices today: US$84.95 at Shop A.";
  assert.equal(wanted([radiance], "US", null), said);
  assert.equal(wanted([[box("MTG Star Trek", "Bundle", ...NEVER)], radiance], "US", null), said);
});

test("a price no other store comes near is not named, and one a second store backs goes first", () => {
  // US$104.95 with the next shop at US$190: the likeliest reading is a pack filed as the box.
  assert.equal(lowest([...NEVER, o("a", 10495), o("b", 19000)], "US"), null);
  assert.deepEqual(lowest([...NEVER, o("a", 10495), o("b", 12594)], "US"), { o: o("a", 10495), sure: true });
  assert.deepEqual(lowest([o("a", 10495), o("a", 19000)], "US"), { o: o("a", 10495), sure: false }, "a second listing of the same shop backs nothing");
  assert.equal(lowest(NEVER, "US"), null);
  const lone = box("Pokémon Delta Reign", "Booster Box", o("a", 9000)), backed = box("Pokémon Chaos Rising", "Booster Box", o("a", 14900), o("b", 14999)), odd = box("Pokémon Perfect Order", "Booster Box", o("a", 2000), o("b", 14999));
  assert.match(wanted([[odd, lone, backed]]), /^Cheapest Pokémon Chaos Rising Booster Box in US stores, .*: US\$149\.00 at Shop A\.$/);
  assert.match(wanted([[odd, lone]]), /^Cheapest Pokémon Delta Reign Booster Box in US stores, /);
  assert.equal(wanted([[odd]]), "");
  // A restock at US$129.99 is no news to a buyer who finds the box at US$73.99 one shop further.
  const rows = [o("a", 7399), o("b", 7999), o("c", 12999), o("a", 9000, "UK")];
  assert.deepEqual(rows.map((x) => nearLowest(x, rows)), [true, true, false, true]);
});

test("the list pages open with their own first answer", () => {
  const back = [{ name: "MTG Star Trek Bundle", cents: 5499, store: "Shop A" }, { name: "Pokémon Perfect Order Booster Box", cents: 13999, store: "Shop B" }, { name: "X", cents: 1, store: "Shop C" }];
  assert.equal(partsText(restocksAnswer(back, "US", DAY)), "Back in stock in US stores, checked by TCG Prices on 21 December 2026: MTG Star Trek Bundle US$54.99 at Shop A, Pokémon Perfect Order Booster Box US$139.99 at Shop B.");
  assert.equal(partsText(restocksAnswer(back.slice(0, 1), "UK", null)), "Back in stock in UK stores, checked by TCG Prices today: MTG Star Trek Bundle £54.99 at Shop A.");
  assert.equal(partsText(dealAnswer({ name: "Yu-Gi-Oh! Rarity Collection 5 Booster Box", cents: 4099, store: "Shop A", pct: 22 }, DAY)), "Top US deal, checked by TCG Prices on 21 December 2026: Yu-Gi-Oh! Rarity Collection 5 Booster Box, US$40.99 at Shop A, 22% under TCGplayer's market price.");
  const up = { name: "Digimon Booster 5.0 Box", cents: 9546, change: 128 }, down = { name: "Pokémon Moon Pack", cents: 5473, change: -64.44 };
  assert.equal(partsText(moversAnswer(up, down, DAY)), "Biggest riser this week, checked by TCG Prices on 21 December 2026: Digimon Booster 5.0 Box, up 128.0% to US$95.46; biggest faller, Pokémon Moon Pack, down 64.4% to US$54.73 (TCGplayer market price).");
  assert.match(partsText(moversAnswer(up, null, DAY)), /up 128\.0% to US\$95\.46 \(TCGplayer market price\)\.$/);
  assert.equal(partsText(hotAnswer(up, DAY)), "Week to 21 December 2026. Biggest price rise: Digimon Booster 5.0 Box, up 128.0% to US$95.46.");
  assert.equal(partsText(singlesHomeAnswer([{ game: "Pokémon", name: "Mewtwo Star", set: "EX Holon Phantoms", cents: 920000 }, { game: "Yu-Gi-Oh!", name: "Relinquished", set: "Magic Ruler", cents: 250000 }], DAY)),
    "Most valuable card by game on 21 December 2026, at TCGplayer's market price: Pokémon, Mewtwo Star (EX Holon Phantoms) US$9,200; Yu-Gi-Oh!, Relinquished (Magic Ruler) US$2,500.");
  for (const none of [restocksAnswer([], "US", DAY), dealAnswer(null, DAY), moversAnswer(null, down, DAY), singlesHomeAnswer([], DAY)]) assert.deepEqual(none, []);
});

test("a sale page opens with a deal in each of its first three countries, in that country's money", () => {
  const line = partsText(saleAnswer([{ market: "AU", name: "MTG Star Trek Bundle", cents: 13995, pct: 13 }, { market: "UK", name: "Pokémon Delta Reign Booster Box", cents: 15000, pct: 12 }, { market: "US", name: "X", cents: 500, pct: 20 }], DAY));
  assert.equal(line, "Top deals, checked by TCG Prices on 21 December 2026: in Australia, MTG Star Trek Bundle A$139.95 (13% under the store median); in the UK, Pokémon Delta Reign Booster Box £150.00 (12% under); in the US, X US$5.00 (20% under).");
  assert.deepEqual(saleAnswer([], DAY), []);
});

test("today's own lines hold a price and a day in the first 200 characters, and name no paid row as a store", () => {
  const home = homeLine();
  assert.ok(home.US, "the server HTML carries the US line");
  for (const [m, parts] of Object.entries(home)) {
    const first = `Every price. One look. ${partsText(parts!)}`.slice(0, 200);
    assert.match(first, /checked by TCG Prices on \d{1,2} \w+ 20\d\d: .*[$£€]\d/, m);
    assert.doesNotMatch(partsText(parts!), /TCGplayer|eBay|Amazon/);
  }
  // Every other list's line, and no product that says its set twice ("Armory Deck: Boltyn Armory Deck: Boltyn").
  const week = movers(7, 300);
  const lines = [dealLine(), week.up.length ? moversLine(week) : [], ...Object.values(restocksLine()), ...sealedHubs().flatMap((h) => Object.values(typeLine(h.items)))].map((l) => partsText(l!));
  for (const line of lines.filter(Boolean)) {
    assert.match(line.slice(0, 160), /checked by TCG Prices on \d{1,2} \w+ 20\d\d: .*\S/);
    assert.match(line, /[$£€]\d/);
  }
  for (const order of [["US", "UK", "CA"], ["AU", "UK", "CA"], ["UK", "US", "AU"], ["SG", "AU", "CA"], ["EU"]] as Market[][]) {
    const top = saleDeals(order), sale = partsText(saleLine(top));
    if (sale) assert.match(sale, /^Top deals, checked by TCG Prices on \d{1,2} \w+ 20\d\d: in [\w ]+, .*\d% under/);
    lines.push(sale);
    // A deal is one only where TCGplayer's own row, in the same table, does not ask less (Glorious Victors, 2026-12-22).
    for (const d of top) assert.ok(!priceOf(Number(d.key.split(":")[1])).offers.some((x) => x.source === "tcgplayer" && x.market === d.market && x.inStock && x.currency === CURRENCY[d.market] && x.cents < d.cents), d.name);
  }
  for (const line of lines) assert.doesNotMatch(line, /(\S.{8,}\S) \1/);
});

test("Black Friday's list keeps the deals its first line names, whatever their percentage", () => {
  const plain = saleDealRows("black-friday").map((r) => r.key), named = saleDeals(["US", "UK", "CA", "AU", "EU", "SG"]).map((d) => d.key);
  const rows = new Set(saleDealRows("black-friday", new Set(named)).map((r) => r.key));
  assert.ok(plain.every((k) => rows.has(k)) && rows.size <= plain.length + named.length);
});

test("a shop whose own name ends in a full stop ends the sentence with it, never two", () => {
  const co = (x: Offer) => (x.source === "a" ? "Geek & Co." : storeName(x));
  const line = byMarket((m) => setAnswer(set([p("Booster Box", [o("a", 10495)]), p("Bundle", [o("a", 3499)])], { storeName: co }), m)).US!;
  assert.equal(partsText(line).split(": ")[1], "Booster Box US$104.95 at Geek & Co., Bundle US$34.99 at Geek & Co.");
  const elsewhere = byMarket((m) => productAnswer({ name: "X...", upcoming: false, day: DAY, dayRead: () => null, storeName: co, offers: [o("a", 15000, "CA")] }, m)).US!;
  assert.match(partsText(elsewhere), /with X\.\.\. in stock on 21 December 2026\. In Canada: C\$150\.00 at Geek & Co\.$/);
});

test("the day is read from the import's time, never made up", () => {
  assert.equal(dayOf("2026-12-21T23:56:51Z"), "21 December 2026");
  for (const bad of [null, undefined, "", "yesterday", "2026-13-41"]) assert.equal(dayOf(bad), null);
});

test("the line is plain text in the HTML, the US one first, and the longest of the six keeps its height", () => {
  const lines = byMarket((m) => setAnswer(set([p("Booster Box", [o("a", 10495), o("b", 11900, "UK")])]), m));
  const html = renderToStaticMarkup(React.createElement(AnswerLine, { lines, tail: "Out 5 February 2027." }));
  assert.match(html, /data-answer=""/);
  assert.match(html, /<strong class="tabular text-ink">US\$104\.95<\/strong> at Shop A\. Out 5 February 2027\.<\/span><\/p>$/);
  assert.doesNotMatch(html, /£119/);
  assert.match(html, /data-hold="TCGplayer.* No Australian store TCG Prices checks .* Out 5 February 2027\."/);
  assert.equal(renderToStaticMarkup(React.createElement(AnswerLine, { lines: {} })), "");
  // The owner's slogan leads the home page's, and is held with it.
  const led = renderToStaticMarkup(React.createElement(AnswerLine, { lines: { US: ["Cheapest: ", { price: "US$1.00" }, "."] }, lead: "Every price. One look." }));
  assert.match(led, /data-hold="Every price\. One look\. Cheapest: US\$1\.00\."><span>Every price\. One look\. Cheapest: <strong/);
  assert.equal(renderToStaticMarkup(React.createElement(AnswerParts, { parts: ["on ", { date: DAY }] })), `on <span data-checked-date="">${DAY}</span>`);
});

test("on every page that has one, nothing but the share button stands between the heading and the line", () => {
  for (const page of ["preorders/page", "preorders/[slug]/page", "sets/[slug]/page", "games/[slug]/page", "games/[slug]/[type]/page", "singles/[game]/page", "singles/[game]/[set]/page", "card/[slug]/page", "sealed/page", "sealed/[type]/page", "compare-trading-card-game-prices/page", "restocks/page", "singles/page", "page"]) {
    const src = readFileSync(`src/app/${page}.tsx`, "utf8");
    const between = src.slice(src.indexOf("</h1>") + 5, src.indexOf("<AnswerLine"));
    assert.ok(src.includes("</h1>") && between.length > 0, `${page} has both`);
    assert.doesNotMatch(between.replace(/\{\/\*[\s\S]*?\*\/\}/g, ""), /<(p|h2|ul|dl|section|Link)\b/, page);
  }
  // The pages whose line is the same in every market: the sentence is the first thing after the heading.
  for (const file of ["app/movers/page", "app/hot-100/page", "app/tools/deal-finder/page", "components/HolidayDealsPage", "components/SaleSeasonPage"]) {
    const src = readFileSync(`src/${file}.tsx`, "utf8");
    assert.match(src.replace(/\{\/\*[\s\S]*?\*\/\}/g, ""), /<\/h1>\s*(\{[\w.> 0&]+ && )?<p className="[^"]+" data-answer="">\s*(\{[\w &]+ \? )?<AnswerParts/, file);
  }
});
