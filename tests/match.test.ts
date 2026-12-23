import { test } from "node:test";
import assert from "node:assert/strict";
import type { Product, SetInfo } from "@/lib/site-types";
import { buildIndex, kindAgrees, matchCard, matchSealed, markersAgree, numbersInTitle, printingOf } from "@/lib/import/match";

const set = (id: number, name: string): SetInfo => ({ id, name, code: String(id), slug: name, releasedOn: "2026-01-01", productCount: 1, upcoming: false });
const card = (id: number, name: string, number: string, setId: number, rarity = "Rare"): Product => ({ id, slug: String(id), name, kind: "card", setId, number, rarity, attrs: {}, sealedType: null, image: null, tcgUrl: "", printings: [] });
const sealed = (id: number, name: string, setId: number): Product => ({ ...card(id, name, "", setId), kind: "sealed", number: null, sealedType: "x" });

const sets = [set(1, "The First Chapter"), set(2, "Hyperia City"), set(3, "Attack of the Vine!")];
const products = [
  card(10, "Elsa - Spirit of Winter", "42/204", 1, "Legendary"),
  card(11, "Elsa - Spirit of Winter (Enchanted)", "207/204", 1, "Enchanted"),
  card(12, "Fru Fru - VIP Guest", "1/204", 2, "Common"),
  card(13, "4*Town - Hottest Band of the Year", "17/204", 3),
  sealed(20, "Disney Lorcana: Hyperia City Booster Box", 2),
  sealed(21, "Disney Lorcana: Hyperia City Booster Box Case", 2),
  sealed(22, "Disney Lorcana: Into the Inkdark Collector Booster Display", 2),
  sealed(23, "Disney Lorcana: Hyperia City Booster Pack", 2),
];
const idx = buildIndex(products, sets, "fraction");

test("card by number and name", () => {
  assert.equal(matchCard("Elsa - Spirit of Winter (42/204) [The First Chapter]", idx)?.product.id, 10);
  assert.equal(matchCard("Elsa - Spirit of Winter - Enchanted - 207/204 - Holo Foil", idx)?.product.id, 11);
  assert.equal(matchCard("Shenzi - Hyena Pack Leader (85//204) [Into the Inklands]", idx), null);
});

test("never matches on number alone", () => {
  assert.equal(matchCard("Mickey Mouse - True Friend 42/204", idx), null);
});

test("bare number with the set in the product type", () => {
  assert.equal(matchCard("4*Town, Hottest Band of the Year (0017) - Cold Foil", idx, "Disney Lorcana Singles > Attack of the Vine!")?.product.id, 13);
  assert.equal(matchCard("4*Town, Hottest Band of the Year (0017)", idx, "Disney Lorcana Singles > Hyperia City"), null);
});

test("foreign-language product is never matched", () => {
  assert.equal(matchSealed("Lorcana - Hyperia City - Japanese Booster Box (16 Packs)", idx), null);
});

test("sealed: box vs case vs collector display", () => {
  assert.equal(matchSealed("Disney Lorcana: Hyperia City - Booster Box", idx)?.product.id, 20);
  assert.equal(matchSealed("Disney Lorcana: Hyperia City Booster Box Case (4 boxes)", idx)?.product.id, 21);
  assert.equal(matchSealed("Disney Lorcana - Into the Inkdark Booster Display - EN", idx), null);
});

test("sealed: a pack bundle is never one pack (live, 2026-10-27: Mad Merchant)", () => {
  assert.equal(matchSealed("Disney Lorcana: Hyperia City Booster Pack", idx)?.product.id, 23);
  assert.equal(matchSealed("Disney Lorcana Pack Bundle - Hyperia City", idx), null);
  assert.equal(matchSealed("Disney Lorcana: Hyperia City Booster Pack Bundle", idx), null);
});

test("variant markers", () => {
  assert.equal(markersAgree("Psycho Gundam (LR+)", "LR+", "Psycho Gundam GD02-012 Parallel"), true);
  assert.equal(markersAgree("Psycho Gundam", "Legend Rare", "Psycho Gundam GD02-012 Parallel"), false);
  assert.equal(markersAgree("Psycho Gundam (LR+)", "LR+", "Psycho Gundam GD02-012"), false);
  assert.equal(printingOf("Elsa - Cold Foil"), "Cold Foil");
  assert.equal(printingOf("Elsa", "Non-Foil"), "Normal");
});

test("set code / initials / bare-number-with-set-tag formats", () => {
  const s2 = [set(1, "The First Chapter"), set(3, "Attack of the Vine!")];
  s2[1].code = "13";
  s2[0].code = "1";
  const idx2 = buildIndex([card(30, "Ariel - On Human Legs", "1/204", 1), card(13, "4*Town - Hottest Band of the Year", "17/204", 3), card(31, "Ursula - Power Hungry", "59/204", 1)], s2, "fraction");
  assert.equal(matchCard("4*Town - Hottest Band of the Year (13-017) (Cold Foil)", idx2)?.product.id, 13);
  assert.equal(matchCard("Ariel - On Human Legs [TFC-1] NM / Normal", idx2)?.product.id, 30);
  assert.equal(matchCard("1TFC-059, L, Ursula - Power Hungry", idx2)?.product.id, 31);
  assert.equal(matchCard("Ariel - On Human Legs (1)", idx2, "Singles | 1 | Character | Lorcana")?.product.id, 30);
  assert.equal(matchCard("Ariel - On Human Legs (1)", idx2, "Singles | 13 | Character"), null);
});

test("every store request names the store's own country (Shopify Markets)", async () => {
  const { countryOf } = await import("@/lib/import/shopify");
  const base = { key: "x", name: "x", base: "https://x", collections: [], kind: "both" as const };
  assert.equal(countryOf({ ...base, market: "AU" }), "AU");
  assert.equal(countryOf({ ...base, market: "UK" }), "GB");
  assert.equal(countryOf({ ...base, market: "EU" }), "ES");
});

// ── Yu-Gi-Oh! ("ygo" numbers, rarity must agree, editions) ─────────────────
const ygoSets = [set(101, "Rarity Collection"), set(102, "Legend of Blue Eyes White Dragon"), set(103, "Maze of Millennia")];
const ygo = [
  card(200, "Ash Blossom & Joyous Spring (Quarter Century Secret Rare)", "RA01-EN008", 101, "Quarter Century Secret Rare"),
  card(201, "Ash Blossom & Joyous Spring (Super Rare)", "RA01-EN008", 101, "Super Rare"),
  card(202, "Ash Blossom & Joyous Spring (Platinum Secret Rare)", "RA01-EN008", 101, "Platinum Secret Rare"),
  card(203, "Blue-Eyes White Dragon", "LOB-001", 102, "Ultra Rare"),
  card(204, "Rare Metal Dragon", "MAZE-EN010", 103, "Rare"),
  card(205, "Blue-Eyes White Dragon", "LOB-E001", 102, "Ultra Rare"),
];
const yidx = buildIndex(ygo, ygoSets, "ygo", { rarityMustAgree: true, rarityAliases: { "Quarter Century Secret Rare": ["QCSR", "QCScR"], "Platinum Secret Rare": ["PlScR"] } });

test("ygo numbers: language is part of the key; other languages never match", () => {
  assert.deepEqual(numbersInTitle("Ash Blossom - RA01-EN008 - QCSR", "ygo"), ["RA01-EN008"]);
  assert.deepEqual(numbersInTitle("Blue-Eyes White Dragon LOB-001 Ultra Rare", "ygo"), ["LOB-001"]);
  assert.deepEqual(numbersInTitle("Dark Magician YGLD-ENA01", "ygo"), ["YGLD-ENA001"]);
  assert.deepEqual(numbersInTitle("Ash Blossom RA01-DE008", "ygo"), []);
  assert.deepEqual(numbersInTitle("Ash Blossom RA01-AE008", "ygo"), []);
  assert.deepEqual(numbersInTitle("Released 2026-11 in a 25-card box", "ygo"), []);
});

test("ygo: the rarity a title names picks the printing; none named between rarities is no match", () => {
  assert.equal(matchCard("Ash Blossom & Joyous Spring - RA01-EN008 - Quarter Century Secret Rare - 1st Edition", yidx)?.product.id, 200);
  assert.equal(matchCard("Ash Blossom & Joyous Spring [RA01-EN008] Super Rare", yidx)?.product.id, 201);
  assert.equal(matchCard("Ash Blossom & Joyous Spring (QCSR) RA01-EN008", yidx)?.product.id, 200);
  assert.equal(matchCard("Ash Blossom & Joyous Spring RA01-EN008 PlScR", yidx)?.product.id, 202);
  assert.equal(matchCard("Ash Blossom & Joyous Spring RA01-EN008", yidx), null);
  assert.equal(matchCard("Ash Blossom & Joyous Spring - RA01-EN008 - Secret Rare", yidx), null);
});

test("ygo: a card named like a rarity, and LOB-001 vs LOB-E001", () => {
  assert.equal(matchCard("Rare Metal Dragon - MAZE-EN010 - Rare - 1st Edition", yidx)?.product.id, 204);
  assert.equal(matchCard("Rare Metal Dragon - MAZE-EN010 - Ultra Rare", yidx), null);
  assert.equal(matchCard("Blue-Eyes White Dragon - LOB-001 - Ultra Rare - Unlimited", yidx)?.product.id, 203);
  assert.equal(matchCard("Blue-Eyes White Dragon - LOB-E001 - Ultra Rare", yidx)?.product.id, 205);
});

test("ygo editions: named edition, single printing, or unknown", () => {
  assert.equal(printingOf("Ash Blossom - RA01-EN008", "Near Mint 1st Edition", ["1st Edition"]), "1st Edition");
  assert.equal(printingOf("Blue-Eyes White Dragon - LOB-001 - Unlimited", "", ["1st Edition", "Unlimited"]), "Unlimited");
  assert.equal(printingOf("Blue-Eyes White Dragon - LOB-001", "Near Mint", ["1st Edition", "Unlimited"]), undefined);
  assert.equal(printingOf("Ash Blossom - RA01-EN008", "Near Mint", ["1st Edition"]), "1st Edition");
  assert.equal(printingOf("Ash Blossom - RA01-EN008 Unlimited", "", ["1st Edition"]), undefined);
  assert.equal(printingOf("Elsa - Spirit of Winter Holo Foil", "", ["Normal", "Foil"]), "Foil");
});

test("used, damaged and graded store listings are left out", async () => {
  const { isUnfitListing } = await import("@/lib/import/match");
  assert.equal(isUnfitListing("Yu-Gi-Oh Dark Crisis - Guardian Grarl - DCR-007 - Used Ultra Rare card"), true);
  assert.equal(isUnfitListing("2002 Yu-Gi-Oh! Magic Ruler 1st Edition #076 Toon World PSA 9"), true);
  assert.equal(isUnfitListing("Ash Blossom & Joyous Spring - RA01-EN008 - Quarter Century Secret Rare - 1st Edition"), false);
  assert.equal(isUnfitListing("Elsa - Spirit of Winter (42/204) [The First Chapter]"), false);
});

test("ygo: real store title formats from the 2026-10-26 probe", () => {
  const p = [
    card(300, "Swiftwind Panther Warrior (Super Rare)", "BETB-EN001", 103, "Super Rare"),
    card(301, "Swiftwind Panther Warrior (Starlight Rare)", "BETB-EN001", 103, "Starlight Rare"),
    card(302, "Garura, Wings of Resonant Life", "RA02-EN024", 101, "Ultra Rare"),
    card(303, "Garura, Wings of Resonant Life (Secret Rare)", "RA02-EN024", 101, "Secret Rare"),
    card(304, "Fiendsmith in Paradise", "INFO-EN072", 103, "Super Rare"),
  ];
  const i = buildIndex(p, ygoSets, "ygo", { rarityMustAgree: true, rarityAliases: { "Starlight Rare": ["StR"], "Ultra Rare": ["UR"], "Super Rare": ["SR"] } });
  assert.equal(matchCard("Swiftwind Panther Warrior (Starlight Rare) [BETB-EN001-StR]", i)?.product.id, 301);
  assert.equal(matchCard("Swiftwind Panther Warrior (Super Rare) [BETB-EN001-SuR]", i)?.product.id, 300);
  assert.equal(matchCard("Garura, Wings of Resonant Life (UR) [RA02 - RA02-EN024]", i)?.product.id, 302);
  assert.equal(matchCard("Fiendsmith in Paradise [INFO-EN072] Super Rare", i)?.product.id, 304);
  assert.equal(matchCard("Yu-Gi-Oh! Crackle Blitzclique CORI-EN012 1st Edition NM", i), null);
});

test("Japanese named in a European shop's language is foreign; card codes read as singles (Haiku trial, 2026-11-26)", async () => {
  const { isForeign, namesCardCode } = await import("@/lib/import/match");
  // The three Japanese listings the 26 Nov trial placed on English products.
  assert.ok(isForeign("One Piece Card Game OP-09 Booster Box Japans"));
  assert.ok(isForeign("Display 24 boosters One Piece OP-09 japonais"));
  assert.ok(isForeign("One Piece Card Game OP-09 Display Japanisch"));
  assert.ok(isForeign("Booster Box Coreano"));
  assert.ok(isForeign("Display chinoise"));
  assert.ok(isForeign("Japanse Booster Box One Piece OP-09"));
  assert.ok(isForeign("Koreaanse Booster Box"));
  assert.ok(isForeign("Booster Box Coreana"));
  assert.ok(isForeign("Japansk Booster Display"));
  // English titles are untouched.
  assert.equal(isForeign("One Piece Card Game Emperors in the New World Booster Box [OP-09]"), false);
  assert.equal(isForeign("Dragon Ball Super Fusion World Booster Box [FB11]"), false);
  // Singles from starter decks and mastery packs carry their card code.
  assert.ok(namesCardCode("Monkey.D.Luffy (ST02-002) - Starter Deck 2: Worst Generation"));
  assert.ok(namesCardCode("Mastery Pack Warrior Card (MPW088)"));
  assert.ok(namesCardCode("Son Goku FB11-084 SR"));
  assert.ok(namesCardCode("Blue-Eyes White Dragon LOB-EN001"));
  assert.ok(namesCardCode("Asta UE01BT/BLC-1-001"));
  const { rawHandleOf } = await import("@/lib/import/match");
  assert.ok(namesCardCode(rawHandleOf("https://shop.test/products/monkey-d-luffy-st02-002?variant=1")));
  assert.equal(namesCardCode(rawHandleOf("https://shop.test/products/one-piece-op-09-booster-box-713237")), false);
  // Set and deck codes are not card codes.
  for (const t of ["One Piece OP-09 Booster Box", "OP09 Booster Box", "Starter Deck [ST-02]", "Union Arena UE25BT My Hero Academia Booster Box", "Pokemon SV10 Elite Trainer Box", "Digimon BT-27 Booster Box", "Gundam Card Game Booster Box [GD06]"])
    assert.equal(namesCardCode(t), false, t);
});

test("Japanese boxes and wrong set codes never match (Gundam Compare, live 2026-11-08)", async () => {
  const { handleOf, isForeign } = await import("@/lib/import/match");
  const gsets: SetInfo[] = [
    { ...set(24804, "Stardust Trails"), code: "GD06" },
    { ...set(24699, "Freedom Ascension"), code: "GD05" },
    { ...set(24767, "Deck Build Box Freedom Ascension"), code: "SC01" },
  ];
  const gidx = buildIndex(
    [sealed(710652, "Stardust Trails Booster Box", 24804), sealed(693621, "Freedom Ascension Booster Box", 24699), sealed(693625, "Freedom Ascension Deck Build Box", 24767)],
    gsets,
    "code",
  );
  // The Avid Collectors (SG): S$70 for the Japanese box on the English box's page.
  assert.equal(matchSealed("Gundam Card Game Booster Box Stardust Trails [GD06] JPN", gidx), null);
  assert.equal(matchSealed("Gundam Card Game Booster Box Stardust Trails (GD06) - Japanese", gidx), null);
  assert.equal(matchSealed("ガンダムカードゲーム ブースターパック Stardust Trails Booster Box", gidx), null);
  assert.ok(isForeign(handleOf("https://theavidcollectors.com/products/gundam-card-game-booster-box-stardust-trails-gd06-jpn?variant=46041928269960")));
  // A stale handle is read for the language only: these are real GD06 boxes, retitled copies of a GD05 listing.
  assert.equal(isForeign(handleOf("https://levelupgames.ca/products/gundam-freedom-ascension-booster-box-gd05-copy?variant=67970350645422")), false);
  assert.equal(isForeign(handleOf("https://northumbriantinsoldier.com/products/gundam-card-game-freedom-ascension-booster-box-gd05-1?variant=1")), false);
  // English boxes still match, with or without the code.
  assert.equal(matchSealed("Gundam Card Game GD06 Stardust Trails Booster Box", gidx)?.product.id, 710652);
  assert.equal(matchSealed("Gundam Card Game: Stardust Trails Booster Box (English)", gidx)?.product.id, 710652);
  assert.equal(matchSealed("Gundam Card Game - Stardust Trails Booster Box [GD-06]", gidx)?.product.id, 710652);
  // A title naming another set's code is no match.
  assert.equal(matchSealed("Gundam Card Game Stardust Trails Booster Box [GD05]", gidx), null);
  assert.equal(matchSealed("Gundam Freedom Ascension Booster Box GD06", gidx), null);
  // The deck build box carries its parent set's code.
  assert.equal(matchSealed("Gundam Freedom Ascension Deck Build Box [GD05]", gidx)?.product.id, 693625);
});

// 2026-11-27: a store title of another kind of product (release event pack, tournament pack, advance deck) must not
// land on the set's plain pack or box case. Real TCGplayer names; titles as shops spell them.
test("a release event or tournament pack is never the set's booster pack", () => {
  const ss = [
    { ...set(23986, "UE23BT: Inuyasha"), line: "ua" },
    { ...set(23987, "UE23BT: Inuyasha Release Event Cards"), line: "ua" },
    { ...set(23300, "Carrying On His Will: 3rd Anniversary Tournament Cards"), line: "op" },
    { ...set(23301, "Carrying On His Will"), line: "op" },
    { ...set(23400, "UE10DC: Bleach: Thousand Year Blood War Advanced Deck"), line: "ua" },
    { ...set(23401, "UE01BT: BLEACH: Thousand-Year Blood War"), line: "ua" },
  ];
  const ps = [
    { ...sealed(1, "Inuyasha - Booster Pack", 23986), sealedType: "Booster Pack" },
    { ...sealed(2, "Inuyasha - Release Event Pack", 23987), sealedType: "Booster Pack" },
    { ...sealed(3, "Carrying On His Will Booster Pack", 23301), sealedType: "Booster Pack" },
    { ...sealed(4, "Carrying On His Will - 3rd Anniversary Tournament 3 Brothers Pack", 23300), sealedType: "Booster Pack" },
    { ...sealed(5, "BLEACH: Thousand-Year Blood War - Booster Box Case", 23401), sealedType: "Case" },
    { ...sealed(6, "Bleach: Thousand Year Blood War - Advance Deck Display Case", 23400), sealedType: "Case" },
    { ...sealed(7, "Inuyasha - Booster Box", 23986), sealedType: "Booster Box" },
  ];
  const ix = buildIndex(ps, ss, "series", { stripSetCodes: true });
  assert.equal(matchSealed("Inuyasha - Booster Pack", ix)?.product.id, 1);
  assert.notEqual(matchSealed("Union Arena Inuyasha Release Event Pack", ix)?.product.id, 1);
  assert.notEqual(matchSealed("Inuyasha - Release Event Pack", ix)?.product.id, 1);
  assert.equal(matchSealed("Carrying On His Will Booster Pack", ix)?.product.id, 3);
  assert.notEqual(matchSealed("One Piece Carrying On His Will - 3rd Anniversary Tournament 3 Brothers Pack", ix)?.product.id, 3);
  assert.notEqual(matchSealed("Bleach: Thousand Year Blood War - Advance Deck Display Case", ix)?.product.id, 5);
  // The set's own spelling, "Advanced Deck", is the same kind as TCGplayer's "Advance Deck": it finds its product.
  assert.equal(matchSealed("Union Arena Bleach: Thousand Year Blood War Advanced Deck Display Case", ix)?.product.id, 6);
  // A kind's words apart are no kind: a box with a promo is still the box.
  assert.equal(matchSealed("Union Arena Inuyasha - Booster Box (24 Pack) + Promo", ix)?.product.id, 7);
});

test("kindAgrees reads a kind as words side by side, from the product or its set", () => {
  assert.ok(kindAgrees("One Piece OP-09 Booster Box (24 Pack) + Promo", "The Four Emperors Booster Box"));
  assert.ok(!kindAgrees("Inuyasha - Release Event Pack", "Inuyasha - Booster Pack", "Inuyasha"));
  assert.ok(kindAgrees("Digimon Beatbreak Release Event Welcome Tamers Pack Vol.2", "Welcome Tamers Pack Vol.2 (ST-23 & ST-24)", "Starter Deck 23: Beatbreak Release Event Cards"));
  assert.ok(kindAgrees("Bleach Advanced Deck Display Case", "Bleach: Thousand Year Blood War - Advance Deck Display Case"));
});

test("European shops' Display, Booster and 1. Auflage titles, and bracketed language tags (EU sweep, 2026-11-29)", async () => {
  const { isForeign } = await import("@/lib/import/match");
  const esets = [set(40, "Blue Lock"), set(41, "Mythic Showdown")];
  const eidx = buildIndex(
    [
      sealed(1, "Blue Lock Booster Box", 40),
      sealed(2, "Blue Lock Booster Pack", 40),
      sealed(3, "Mythic Showdown Booster Box [1st Edition]", 41),
    ],
    esets,
    "series",
  );
  const id = (t: string) => matchSealed(t, eidx)?.product.id ?? null;
  assert.equal(id("Union Arena - Blue Lock - Display [ENG]"), 1);
  assert.equal(id("Union Arena Blue Lock Display Box (EN)"), 1);
  assert.equal(id("Union Arena - Blue Lock - Booster [ENG]"), 2);
  assert.equal(id("Mythic Showdown Booster Display (1. Auflage) - English"), 3);
  // Never a count of boosters, a German print or the shop's edition word alone.
  assert.equal(id("Union Arena Blue Lock 3 Booster"), null);
  assert.equal(id("Union Arena Blue Lock Display DE"), null);
  assert.equal(id("Mythic Showdown Booster Display 1. Auflage"), null);
  assert.equal(id("Union Arena Blue Lock Booster Box (DE)"), null);
  assert.ok(isForeign("[FR] Union Arena Blue Lock Booster Box"));
  assert.equal(isForeign("Union Arena Blue Lock Booster Box (EN/DE)"), false);
});

test("a title that ends in a language code is that language's print (read on the shops' own pages, 2026-12-22)", async () => {
  const { isForeign } = await import("@/lib/import/match");
  // Each stood on an English product's page (the last one on DexCompare's); the first five as the lowest price in Europe.
  for (const t of [
    "Armory Deck: Boltyn - ITA",
    "Flesh and Blood - Deck Chapitre 1 - Kayo - FR",
    "Riftbound Origins - display 24 boosters - FR JCC",
    "Star Wars Unlimited - Master and Apprentice: Count Dooku and Asajj Ventress Twin Suns Deck DE",
    "FFG - Star Wars: Unlimited - Icons 2027 Edition: Starter Box - DE",
    "FLESH & BLOOD TCG - PART THE MISTVEIL BOOSTER DISPLAY (24 PACKS) - ITA",
    "Armory Deck - Olympia - Flesh and Blood - FR",
    "ETB Pokemon Prismatic Evolutions – ESP",
  ])
    assert.ok(isForeign(t), t);
  // The English one beside it, two languages, an English word in capitals, and a small-letter "de" are not.
  for (const t of [
    "Star Wars Unlimited - Against the Odds: Ahsoka Tano and Captain Rex Twin Suns Deck EN",
    "Riftbound Radiance - Showdown Deck Evelynn vs Seraphine - EN - JCC",
    "Union Arena Blue Lock Booster Box EN / DE",
    "Union Arena Blue Lock Display - ENG - DE",
    "Secret Lair Superdrop: OUR SHOW IS ON FRIDAY, CAN YOU MAKE IT",
    "Caja de sobres de",
  ])
    assert.equal(isForeign(t), false, t);
});
