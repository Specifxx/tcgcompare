// An eBay row opens every price table, so its listing must be THIS sealed product: whole, undamaged, the right year and set
// (lib/import/ebay-title.ts, 2026-12-22). Every title below is a real eBay title read on 22 Dec 2026, on the product it stood
// for: the wrong ones were on the site.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Product, SetInfo } from "@/lib/site-types";
import { listingMatches, pickBest, useListingNames, useSetEditions, type ItemSummary } from "@/lib/import/ebay";
import { listingNames, refusedTitle } from "@/lib/import/ebay-title";
import { SITE } from "@/site.config";

const set = (id: number, line: string, name: string): SetInfo => ({ id, line, name, code: "", slug: String(id), releasedOn: null, productCount: 1, upcoming: false });
let next = 1;
const at = (setId: number, ...names: string[]): Product[] =>
  names.map((name) => ({ id: next++, slug: "", name, kind: "sealed", setId, number: null, rarity: null, attrs: {}, sealedType: "x", image: null, tcgUrl: "", printings: [] }));

const sets = [
  set(1, "pkm", "ME01: Mega Evolution"), set(2, "pkm", "ME02: Phantasmal Flames"), set(3, "pkm", "ME03: Perfect Order"), set(4, "pkm", "ME05: Pitch Black"),
  set(5, "pkm", "SV01: Scarlet & Violet Base Set"), set(6, "pkm", "SV09: Journey Together"), set(7, "pkm", "SV10: Destined Rivals"), set(8, "pkm", "SV08: Surging Sparks"),
  set(9, "pkm", "SV: Black Bolt"), set(10, "pkm", "SWSH11: Lost Origin"), set(11, "pkm", "SV: Prismatic Evolutions"), set(12, "pkm", "ME: 30th Celebration"),
  set(13, "pkm", "First Partner Collection 2026"), set(14, "pkm", "Miscellaneous Cards & Products"), set(15, "pkm", "ME: Ascended Heroes"),
  set(20, "mtg", "March of the Machine"), set(21, "mtg", "March of the Machine: The Aftermath"), set(22, "mtg", "Duskmourn: House of Horror"), set(23, "mtg", "The Lost Caverns of Ixalan"),
  set(24, "mtg", "Star Trek"), set(25, "mtg", "The Hobbit"), set(26, "mtg", "Commander: FINAL FANTASY"), set(27, "mtg", "Secret Lair Drop Series"), set(28, "mtg", "Commander: Wilds of Eldraine"),
  set(29, "mtg", "Commander: The Lord of the Rings: Tales of Middle-earth"), set(30, "mtg", "Secret Lair Series"),
  set(40, "ygo", "Burst Protocol"), set(41, "ygo", "Phantom Revenge"), set(42, "ygo", "Galactic Overlord"), set(43, "ygo", "Doom of Dimensions"),
  set(44, "ygo", "Battles of Legend: Terminal Revenge"), set(45, "ygo", "Structure Deck: Pendulum Domination"), set(46, "ygo", "Starter Deck: Yugi Reloaded"),
  set(47, "mtg", "Aetherdrift"), set(48, "dg", "Great Legend"), set(49, "ua", "UE22BT: CHAINSAW MAN Release Event Cards"),
  set(52, "op", "OP11: A Fist of Divine Speed"), set(53, "op", "OP11: A Fist of Divine Speed Release Event Cards"), set(54, "op", "ST-29: Starter Deck 29 Egghead"),
  set(55, "fab", "Compendium of Rathe - Antiquity Pack"), set(56, "pal", "Palworld Promo Cards"),
  set(50, "op", "One Piece Promotion Cards"), set(51, "op", "EB03: Extra Booster One Piece Heroines Edition"),
  set(60, "ws", "Kaguya-Sama: Love is War?"), set(61, "ws", "GODDESS OF VICTORY: NIKKE"), set(62, "ua", "UEX08BT: BLEACH: Thousand-Year Blood War Vol.3"),
  set(70, "fab", "History Pack Vol.1"), set(71, "cfv", "D-TB04: Touken Ranbu ONLINE 2023"), set(72, "ele", "Daybreak [First Edition]"), set(73, "dbs", "Chromatic Ascension"),
  set(74, "rb", "Riftbound Bundles"), set(75, "lor", "Reign of Jafar"),
  // The rows read on 24 Dec.
  set(80, "pkj", "SV3a: Raging Surf"), set(81, "ua", "UE17BT: SOLO LEVELING"), set(82, "mtg", "Marvel Super Heroes"), set(83, "lor", "Attack of the Vine!"),
  set(84, "ygo", "Duelist Pack: Jaden Yuki"), set(85, "ygo", "Duelist Pack: Jaden Yuki 2"), set(86, "ygo", "Dragons of Legend"), set(87, "ygo", "Ghosts From the Past: The 2nd Haunting"),
  set(88, "ygo", "Ghosts From the Past"), set(89, "ygo", "Star Pack 2014"), set(90, "mtg", "Commander: March of the Machine"), set(91, "mtg", "Commander: Bloomburrow"),
];
const products = [
  ...at(1, "Mega Evolution Booster Bundle"),
  ...at(2, "Phantasmal Flames Booster Box", "Phantasmal Flames Elite Trainer Box", "Phantasmal Flames Pokemon Center Elite Trainer Box (Exclusive)"),
  ...at(3, "Perfect Order Elite Trainer Box", "Perfect Order Pokemon Center Elite Trainer Box"),
  ...at(4, "Pitch Black Booster Bundle", "Pitch Black Elite Trainer Box"),
  ...at(5, "Scarlet & Violet Booster Bundle", "Scarlet & Violet Booster Box Case"),
  ...at(6, "Journey Together Booster Bundle"),
  ...at(7, "Destined Rivals Booster Box", "Destined Rivals Booster Bundle"),
  ...at(8, "Surging Sparks Booster Box Case", "Surging Sparks Elite Trainer Box Case", "Surging Sparks Booster Bundle Case (LGS)"),
  ...at(9, "Black Bolt Elite Trainer Box", "Black Bolt Pokemon Center Elite Trainer Box (Exclusive)"),
  ...at(10, "Lost Origin Elite Trainer Box Case"),
  ...at(11, "Prismatic Evolutions Surprise Box", "Prismatic Evolutions Booster Bundle + Surprise Box Bundle (Sam's Club)"),
  ...at(12, "30th Celebration Ultra-Premium Collection [Day]", "30th Celebration Booster Bundle"),
  ...at(13, "First Partner Illustration Collection (Series 1)", "First Partner Illustration Collection (Series 3)"),
  ...at(14, "Infernape V Box", "Team Rocket Tin [Team Rocket's Mewtwo ex]", "Team Rocket Tin [Team Rocket's Persian ex]", "Mega Battle Deck (Mega Gengar ex)", "Mega Battle Deck (Mega Diancie ex)", "Pokemon TCG: Trainer's Toolkit (2020)", "Pokemon TCG: Trainer's Toolkit (2022)", "Holiday Calendar 2024", "Holiday Calendar 2025", "Pokemon - Poke Ball Tin - Quick Ball"),
  ...at(15, "Ascended Heroes Booster Bundle", "Ascended Heroes Booster Bundle Display"),
  ...at(20, "March of the Machine - Bundle"),
  ...at(21, "March of the Machine: The Aftermath - Bundle"),
  ...at(22, "Duskmourn: House of Horror - Bundle", "Duskmourn: House of Horror - Nightmare Bundle"),
  ...at(23, "The Lost Caverns of Ixalan - Bundle"),
  ...at(24, "Star Trek - Bundle"),
  ...at(25, "The Hobbit - Collector Booster Pack", "The Hobbit - Play Booster Pack", "The Hobbit - Play Pack"),
  ...at(26, "FINAL FANTASY Commander Deck - FINAL FANTASY VII Limit Break", "FINAL FANTASY Commander Deck - FINAL FANTASY VII Limit Break (Game Edition)", "FINAL FANTASY Commander Deck - FINAL FANTASY VII Limit Break (Collector's Edition)"),
  ...at(27, "Secret Lair Drop: Secret Lair x Marvel's Storm - Non-Foil Edition", "Secret Lair Drop: Secret Lair x The Hobbit: Desolation - Traditional Foil Edition", "Secret Lair Drop: Cats Are Better Than Dogs - Non-Foil Edition", "Secret Lair Drop: Dogs Are Better Than Cats - Non-Foil Edition"),
  ...at(28, "Wilds of Eldraine Commander Deck - Virtue and Valor"),
  ...at(29, "The Lord of the Rings: Tales of Middle-earth Commander Deck - Food and Fellowship"),
  ...at(30, "Secret Lair: Ultimate Edition Box"),
  ...at(40, "Burst Protocol Booster Box [1st Edition]"),
  ...at(41, "Phantom Revenge Booster Box [1st Edition]"),
  ...at(42, "Galactic Overlord - Booster Pack [1st Edition]", "Galactic Overlord - Booster Pack [Unlimited Edition]"),
  ...at(43, "Doom of Dimensions Sleeved Booster Pack", "Doom of Dimensions Booster Pack [1st Edition]"),
  ...at(44, "Battles of Legend: Terminal Revenge Booster Pack"),
  ...at(45, "Pendulum Domination Structure Deck"),
  ...at(46, "Yugi Reloaded Starter Deck"),
  ...at(47, "Aetherdrift - Finish Line Bundle Case"),
  ...at(48, "Great Legend Booster Pack"),
  ...at(49, "CHAINSAW MAN - Release Event Pack"),
  ...at(52, "A Fist of Divine Speed Booster Pack"),
  ...at(53, "A Fist of Divine Speed - Release Event Pack"),
  ...at(54, "Starter Deck 29: Egghead", "Starter Deck 29: Egghead Display"),
  ...at(55, "Compendium of Rathe - Antiquity Pack"),
  ...at(56, "PR Card Pack Vol.1"),
  ...at(50, "One Piece Card Game Illustration Box Vol. 1"),
  ...at(51, "Extra Booster: One Piece Heroines Edition Pack", "Extra Booster: One Piece Heroines Edition Box"),
  ...at(60, "Kaguya-sama Love is War? Booster Box"),
  ...at(61, "GODDESS OF VICTORY: NIKKE Booster Box Case"),
  ...at(62, "BLEACH: Thousand-Year Blood War Vol. 3 - Sleeved Booster Pack"),
  ...at(70, "History Pack Vol.1 Booster Box"),
  ...at(71, "D-TB04: Touken Ranbu ONLINE 2023 Booster Box"),
  ...at(72, "Daybreak [First Edition] - Booster Box"),
  ...at(73, "Chromatic Ascension Booster Pack"),
  ...at(74, "T1 Worlds Champion Signature Edition Bundle"),
  ...at(75, "Disney Lorcana: Reign of Jafar Illumineer's Trove"),
  ...at(80, "Raging Surf Booster Box"),
  ...at(81, "SOLO LEVELING - Booster Box (First Edition)", "SOLO LEVELING - Booster Box (Second Edition)"),
  ...at(82, "Marvel Super Heroes - Bundle"),
  ...at(83, "Disney Lorcana: Attack of the Vine! Prerelease Box Case"),
  ...at(84, "Duelist Pack: Jaden Yuki Booster Pack [1st Edition]"),
  ...at(85, "Duelist Pack: Jaden Yuki 2 Booster Pack [1st Edition]"),
  ...at(86, "Dragons of Legend Booster Pack", "Dragons of Legend Booster Pack [Unlimited Edition]"),
  ...at(87, "Ghosts From the Past: The 2nd Haunting Mini Box [1st Edition]"),
  ...at(88, "Ghosts From the Past Box [1st Edition]"),
  ...at(89, "Star Pack 2014 Booster Pack"),
  ...at(90, "March of the Machine Commander Deck - Tinker Time"),
  ...at(91, "Bloomburrow Commander Deck - Animated Army", "Bloomburrow Deluxe Commander Kit - Animated Army"),
];
const named = (name: string) => products.find((p) => p.name === name) ?? assert.fail(`no product ${name}`);
const names = listingNames(products, sets, SITE.lines);
const line = (p: Product) => sets.find((s) => s.id === p.setId)?.line;
useSetEditions(sets);
useListingNames(products, sets);

const RIGHT: [string, string][] = [
  ["Phantasmal Flames Booster Box", "Pokemon TCG Mega Evolution Phantasmal Flames BOOSTER BOX Factory Sealed 36 Packs"],
  ["Phantasmal Flames Pokemon Center Elite Trainer Box (Exclusive)", "Pokémon ETB Phantasmal Flames Pokemon Center Elite Trainer Box"],
  ["Black Bolt Pokemon Center Elite Trainer Box (Exclusive)", "Pokemon Center Black Bolt Pokemon Elite Trainer Box ETB Factory Sealed"],
  ["Infernape V Box", "Pokemon Infernape V Showcase Box Factory Sealed"],
  ["Team Rocket Tin [Team Rocket's Mewtwo ex]", "Pokémon TCG Team Rocket Tin Rocket's Mewtwo ex (5 Packs)!! Destined Rivals"],
  ["Surging Sparks Booster Bundle Case (LGS)", "Pokemon Scarlet & Violet Surging Sparks Booster Bundle 20 Box Case"],
  ["Pokemon - Poke Ball Tin - Quick Ball", "Pokemon TCG PokeBall Tin - Quick Ball E22 Evolving Skies Tin Or SV Tin Date 2020"],
  ["History Pack Vol.1 Booster Box", "Flesh and Blood History Pack 1 Booster Box 36 Packs 1HP Factory Sealed"],
  ["D-TB04: Touken Ranbu ONLINE 2023 Booster Box", "Cardfight!! Vanguard Title Booster 04 Touken Ranbu Online 2023 Booster Box"],
  ["Secret Lair Drop: Secret Lair x Marvel's Storm - Non-Foil Edition", "MTG Secret Lair Drop: Secret Lair x Marvel's Storm - Non-Foil Edition"],
  ["Secret Lair Drop: Secret Lair x The Hobbit: Desolation - Traditional Foil Edition", "Secret Lair x The Hobbit: Desolation Traditional Foil Edition MTG Sealed"],
  ["Secret Lair Drop: Cats Are Better Than Dogs - Non-Foil Edition", "Secret Lair Drop: Cats Are Better Than Dogs - Non-Foil Edition"],
  ["The Lord of the Rings: Tales of Middle-earth Commander Deck - Food and Fellowship", "MTG LOTR Tales of Middle-Earth Commander Deck - Food and Fellowship New Unopened"],
  ["Doom of Dimensions Sleeved Booster Pack", "Yu-Gi-Oh! Doom of Dimensions 1st Edition Sleeved Booster Pack Sealed"],
  ["Chromatic Ascension Booster Pack", "Dragon Ball Super Masters Chromatic Ascension DBS-B32 Booster Pack 12 Cards"],
  ["Daybreak [First Edition] - Booster Box", "Elestrals TCG Daybreak Booster Box 1st Edition 36 Packs - Factory Sealed"],
  ["T1 Worlds Champion Signature Edition Bundle", "Riftbound x T1 2025 Worlds Champion Signature Bundle Edition, SEALED, English"],
  // A pack whose own name says event, topper or promo; a case that says how many boxes it holds.
  ["Great Legend Booster Pack", "Great Legend BT04 Sleeved Booster Pack 2021 Bandai Digimon Card Game English"],
  ["A Fist of Divine Speed - Release Event Pack", "One Piece Card Game OP11 A Fist of Divine Speed Sealed Release Event Pack Sealed"],
  ["Compendium of Rathe - Antiquity Pack", "Flesh & Blood Compendium of Rathe Antiquity Box Topper Pack Factory Sealed"],
  ["PR Card Pack Vol.1", "Palworld Official Card Game (OCG / TCG) PR Card Pack Vol. 1 - SEALED Promo Pack"],
  ["Aetherdrift - Finish Line Bundle Case", "Aetherdrift English Finish Line Bundle MTG Case x6 Boxes"],
  // Read on 24 Dec: words the new rules look for, in titles that are right.
  ["Prismatic Evolutions Booster Bundle + Surprise Box Bundle (Sam's Club)", "Pokémon Prismatic Evolutions Surprise Box + Booster Bundle 2-Pack Eevee"],
  ["Destined Rivals Booster Bundle", "Pokémon TCG Destined Rivals Booster Bundle 6 Booster Packs Factory Sealed"],
  ["SOLO LEVELING - Booster Box (Second Edition)", "Union Arena Solo Leveling Second Edition Booster Box English Sealed"],
  ["Dragons of Legend Booster Pack [Unlimited Edition]", "Yugioh Dragons of Legend 1 Booster Pack Unlimited Sealed"],
  ["Duelist Pack: Jaden Yuki 2 Booster Pack [1st Edition]", "Yugioh DUELISTPACK JADEN YUKI 2 Booster Pack 1st Edition Sealed"],
  ["Raging Surf Booster Box", "Pokemon Raging Surf sv3a Japanese Booster Box Factory Sealed w/ Shrink 30 Packs"],
  ["Star Pack 2014 Booster Pack", "1 Yu-Gi-Oh! Star Pack 2014 Booster Pack Sealed"],
  ["Bloomburrow Deluxe Commander Kit - Animated Army", "Magic The Gathering Bloomburrow Deluxe Commander Kit Animated Army NEW"],
];

const WRONG: [string, string][] = [
  // Another product of the same game.
  ["Mega Evolution Booster Bundle", "Pokemon TCG Mega Evolution Pitch Black Booster Bundle Sealed"],
  ["Scarlet & Violet Booster Bundle", "Journey Together Scarlet & Violet Pokemon Booster Bundle"],
  ["Perfect Order Pokemon Center Elite Trainer Box", "Pokémon  Perfect Order Elite Trainer Box ETB New & Sealed"],
  ["Lost Origin Elite Trainer Box Case", "Pokemon Sword & Shield Lost Origin PC Center Elite Trainer Box Sealed Case 4 ETB"],
  ["Mega Battle Deck (Mega Gengar ex)", "Pokémon Mega Battle Deck – Mega Diancie ex Promo – Factory Sealed – English"],
  ["Surging Sparks Booster Box Case", "Pokemon Scarlet & Violet: Surging Sparks Elite Trainer 10-Box Case"],
  ["March of the Machine - Bundle", "March of the Machine: The Aftermath - Bundle"],
  ["Duskmourn: House of Horror - Bundle", "MTG Duskmourn House of Horrors Nightmare Bundle Sealed/Unopened"],
  ["The Lost Caverns of Ixalan - Bundle", "Magic The Gathering Lost Caverns Of Ixalan Bundle Gift Edition Box NEW MTG Cards"],
  ["FINAL FANTASY Commander Deck - FINAL FANTASY VII Limit Break (Game Edition)", "Magic: The Gathering Final Fantasy VII Commander Deck Limit Break A3"],
  ["Secret Lair Drop: Dogs Are Better Than Cats - Non-Foil Edition", "Secret Lair Drop: Cats Are Better Than Dogs - Non-Foil Edition"],
  // "Yugioh" is the game, not the Yugi of the deck's name (Kaiba Reloaded is no product of ours, so only the missing word tells).
  ["Yugi Reloaded Starter Deck", "Yugioh Yu-Gi-Oh! TCG Starter Deck Kaiba Reloaded NEW x1 ULTIMATE RARE BLUE-EYES"],
  // Another kind of pack of the same set: given away, won, or two cards in a hanger.
  ["Great Legend Booster Pack", "Digimon TCG Great Legend BT04 Power Up Pack - 2 Cards NEW/SEALED"],
  ["Battles of Legend: Terminal Revenge Booster Pack", "Yu-Gi-Oh Battles of Legend Terminal Revenge Booster Hanger Pack New Sealed TCG"],
  ["A Fist of Divine Speed Booster Pack", "One Piece Card Game OP11 A Fist of Divine Speed Sealed Release Event Pack Sealed"],
  // Another year, volume, series or print run.
  ["Pokemon TCG: Trainer's Toolkit (2020)", "Pokemon TCG: Trainer's Toolkit 2022 Sealed"],
  ["Holiday Calendar 2024", "BRAND NEW-Pokemon TCG Holiday Calendar 2025 & BTS 2024 Collector's Chest-SEALED"],
  ["First Partner Illustration Collection (Series 1)", "Pokemon TCG First Partner Illustration Collection Series 3 Factory Sealed New"],
  ["One Piece Card Game Illustration Box Vol. 1", "Bandai Namco  One Piece Card Game Illustration Box Volume 4"],
  ["Kaguya-sama Love is War? Booster Box", "Weiss Schwarz: Booster Box - Kaguya-Sama Love is War Vol.2 : Ultra Romantic"],
  ["Galactic Overlord - Booster Pack [1st Edition]", "Yugioh Cards Galactic Overlord Booster Pack (9 Cards) Unlimited edition"],
  // A part of it, several, or loose packs.
  ["30th Celebration Ultra-Premium Collection [Day]", "NO PACKS Pokémon 30th Celebration Ultra Premium Collection Day/Night  w Promos"],
  ["Pitch Black Elite Trainer Box", "Pokemon TCG Pitch Black Elite Trainer Box NO BOX/ ALL SEALED"],
  ["Prismatic Evolutions Surprise Box", "Protector for Pokemon Prismatic Evolutions Surprise Box - UV & Scratch-Resistant"],
  ["Destined Rivals Booster Box", "Pokémon TCG Destined Rivals 18x Sealed Booster Packs 1/2 Half Booster Box SV10"],
  ["Wilds of Eldraine Commander Deck - Virtue and Valor", "MTG Virtue And Valor SEALED DECK ONLY Wilds of Eldraine Commander Deck"],
  ["Secret Lair: Ultimate Edition Box", "Magic The Gathering Secret Lair Ultimate Edition Hidden Pathways Cards with Box"],
  ["Star Trek - Bundle", "MTG Star Trek Play Booster Pack 14 Cards English  5 Pack Bundle"],
  ["The Hobbit - Collector Booster Pack", "Magic The Gathering MTG The Hobbit Collector Play Pack 3 Booster Packs + Promo"],
  ["Burst Protocol Booster Box [1st Edition]", "Yu-Gi-Oh Burst Protocol 1st Edition English TCG Sealed Mini Booster Box 4 Packs"],
  ["Phantom Revenge Booster Box [1st Edition]", "Yugioh Phantom Revenge Booster Box 1st Edition 4 PackFactory Sealed"],
  ["BLEACH: Thousand-Year Blood War Vol. 3 - Sleeved Booster Pack", "Union Arena Bleach Vol. 3 Thousand-Year Blood War UEX08BT Sleeved Booster (2)"],
  ["Disney Lorcana: Reign of Jafar Illumineer's Trove", "Disney Lorcana Reign of Jafar Sealed Illumineers Trove Quest & 2 Starter Decks"],
  ["Pendulum Domination Structure Deck", "Yugioh TCG Pendulum Domination 1st Edition Structure Decks x 3 SEALED!"],
  ["CHAINSAW MAN - Release Event Pack", "Union Arena - Chainsaw Man - Release Event Promo Pack x 2 - English - New/Sealed"],
  ["Starter Deck 29: Egghead", "One Piece Egghead Starter Deck [ST29] DECK BLOCK ONLYx 2"],
  // An opened case.
  ["GODDESS OF VICTORY: NIKKE Booster Box Case", "Weiss Schwarz NIKKE Goddess of Victory Case 24 Boxes 1st Ed Open Shipper"],
  // Read on 24 Dec: a seller's own bundle of something else, or of fewer packs.
  ["30th Celebration Booster Bundle", "2 Pokemon TCG 30th Celebration Battle Deck Bundle Umbreon & Espeon ex Sealed New"],
  ["Ascended Heroes Booster Bundle", "2 Pokemon TCG ME2.5 Ascended Heroes 2-Pack Blister Bundle Larry Erika Sealed New"],
  ["Marvel Super Heroes - Bundle", "Two MTG Marvel Super Heroes Jumpstart Booster Bundle 2 Pack 40 Cards Sealed NEW"],
  ["Destined Rivals Booster Bundle", "Pokémon TCG Destined Rivals Pack Bundle – Sealed Booster Packs - 5-Pack"],
  // To be opened in front of a camera; a broken seal.
  ["Lost Origin Elite Trainer Box Case", "RIP LIVE ONLY Pokemon TCG Sword & Shield Lost Origin Elite Trainer Box Case"],
  ["Disney Lorcana: Attack of the Vine! Prerelease Box Case", "Disney Lorcana Attack Of The Vine Pre-release Kit CASE Top Seal Tape Broke"],
  // The second of two, a second printing, or both at once.
  ["Secret Lair: Ultimate Edition Box", "MTG Secret Lair Ultimate Edition II (2) Hidden Pathways Box Set SEALED*CCGHouse*"],
  ["SOLO LEVELING - Booster Box (First Edition)", "Union Arena Solo Leveling Re-Print Booster Box English *New/Sealed*"],
  ["SOLO LEVELING - Booster Box (Second Edition)", "Union Arena Solo Leveling 1st Edition Booster Box English Sealed"],
  ["Duelist Pack: Jaden Yuki Booster Pack [1st Edition]", "Yugioh DUELISTPACK JADEN YUKI 2 Booster Pack 1st Edition Sealed"],
  ["Dragons of Legend Booster Pack", "Yugioh Dragons of Legend 1 Booster Pack Unlimited Sealed"],
  ["Ghosts From the Past: The 2nd Haunting Mini Box [1st Edition]", "Yu-Gi-Oh! Ghosts from the Past 1 + 2nd Haunting Mini Box Sealed 1st Edition"],
  // A Japanese set on the page of an English series' first box.
  ["Scarlet & Violet Booster Box Case", "Pokemon Card Booster Box Raging Surf sv3a Scarlet & Violet  Sealed Case 12 Boxes"],
  // A count in front of the game's name; Costco's kit, which holds the deck and packs.
  ["Star Pack 2014 Booster Pack", "8 Yu-Gi-Oh Star Pack VRAINS 1st Edition Booster - Sealed 2014 Gravity Feed Pack"],
  ["March of the Machine Commander Deck - Tinker Time", "MTG March Of The Machine Tinker Time Deluxe Commander Deck Kit Costco Masters"],
  ["Bloomburrow Commander Deck - Animated Army", "MTG Bloomburrow Animated Army Deluxe Commander Deck Kit Factory Sealed"],
];

test("a right listing keeps its row", () => {
  for (const [name, title] of RIGHT) {
    assert.equal(refusedTitle(named(name), title, names), null, `${name} ← ${title}`);
    assert.equal(listingMatches(named(name), title), true, `${name} ← ${title}`);
  }
});

test("another product, a part of one or a damaged one never opens a price table", () => {
  for (const [name, title] of WRONG) assert.equal(listingMatches(named(name), title), false, `${name} ← ${title}`);
});

test("no product's own name is refused, and none is taken for another product's", () => {
  for (const p of products) {
    assert.equal(refusedTitle(p, p.name, names), null, p.name);
    // Within a game: a search carries its game's own words, so another game's listing never comes back.
    for (const q of products) if (q !== p && line(q) === line(p)) assert.equal(listingMatches(p, q.name), false, `${p.name} ← ${q.name}`);
  }
});

test("damage, parts and warnings are read in the title; the product's own words never count against it", () => {
  const box = named("Phantasmal Flames Booster Box");
  const good = "Pokemon Phantasmal Flames Booster Box Factory Sealed";
  assert.equal(refusedTitle(box, good, names), null);
  for (const said of ["Small Tear", "BOX ONLY", "- please read", "SEE DESCRIPTION", "(READ)", "crushed corner", "Dented", "missing shrink", "opened box", "AS IS", "break spot", "resealed", "with minor damage", "Half", "MP"])
    assert.notEqual(refusedTitle(box, `${good} ${said}`, names), null, said);
  for (const fine of ["NM", "Ships from USA box in box", "36 Packs", "Free Shipping", "In Hand", "US Seller"]) assert.equal(refusedTitle(box, `${good} ${fine}`, names), null, fine);
  const mystery = { ...box, id: 999, name: "Mystery Booster 2 - Booster Box" };
  assert.equal(refusedTitle(mystery, "MTG Mystery Booster 2 Booster Box Sealed", null), null);
});

test("without the catalogue's names the title's own words are still read", () => {
  const box = named("Phantasmal Flames Booster Box");
  assert.equal(refusedTitle(box, "Pokemon Phantasmal Flames Booster Box", null), null);
  assert.match(refusedTitle(box, "Pokemon Phantasmal Flames Booster Box NO PACKS", null) ?? "", /^part/);
});

test("a sealed listing eBay itself files as used, opened, graded or a single card is passed over for the next one", () => {
  const box = named("Phantasmal Flames Booster Box");
  const it = (price: string, condition?: string): ItemSummary => ({
    title: "Pokemon Phantasmal Flames Booster Box Factory Sealed", price: { value: price, currency: "USD" }, condition,
    itemLocation: { country: "US" }, shippingOptions: [{ shippingCost: { value: "0.00", currency: "USD" } }], itemWebUrl: `https://www.ebay.com/itm/${price}`,
  });
  assert.equal(pickBest(box, "US", [it("200.00", "Used"), it("210.00", "Ungraded"), it("220.00", "Open box"), it("230.00", "Graded"), it("300.00", "New/Factory Sealed")])?.cents, 30000);
  assert.equal(pickBest(box, "US", [it("300.00", "Brand New")])?.cents, 30000);
  assert.equal(pickBest(box, "US", [it("300.00")])?.cents, 30000, "a seller who set no condition is read by the title");
  // The shops' band (sanity.ts ebayBand): the fake at the bottom is passed over, not the product.
  assert.equal(pickBest(box, "US", [it("220.00", "New"), it("289.00", "New")], { min: 25875, max: 65000 })?.cents, 28900);
  assert.equal(pickBest(box, "US", [it("649.99", "New")], { min: 0, max: 46800 }), null);
});
