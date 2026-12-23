// One card out of a deck or a pack is not the deck or the pack (lib/import/single-card.ts; DECISIONS.md, 2026-12-23). Every title and
// link below is a shop's own, read on 22 and 23 December 2026.
import assert from "node:assert/strict";
import { test } from "node:test";
import { SITE } from "../src/site.config";
import { cardNameOf, gameWords, setNamesOf, singleCardIn, singleCardJudge, type CardGame, type GameNames } from "../src/lib/import/single-card";
import type { Product } from "../src/lib/site-types";

// The cards and sets TCGplayer lists that these titles name, and the ones that could fool the rule.
const CARDS: Record<string, string[]> = {
  fab: ["Clash of Bravado (Red)", "Big Blinder", "Dusk Path Pilgrimage (Red)", "Concoct Agony", "Miraging Metamorph (Red)", "Alpha Rampage", "Art of War", "Prized Fighter"],
  gun: ["Amuro Ray", "Corsica Base", "Lockon Stratos (Neil)", "Tallgeese III", "Zaku III", "Wing Gundam Zero"],
  sve: ["Refined Metal Axe", "Axel's Gambit"],
  swu: ["Howler Pack (Hyperspace)"],
  ga: ["Call the Pack", "Zander, Blinding Steel"],
  dg: ["Dan Yuki", "Kanan Yuki"],
  lor: ["With a Few Good Friends", "Ursula - Deceiver of All", "Attack of the Vine!"],
  ygo: ["The Hallowed Azamina", "Pharaoh's Servant"],
  mtg: ["Isperia, Supreme Judge", "Avengers Assemble", "Beam Me Up", "Murder"],
  cfv: ["Cardfight Vanguard"],
  ff: ["Heavensward"],
  cr: ["Legendary Cookie"],
  bss: ["Inverted World Chronicle"],
};
const SETS: Record<string, string[]> = { lor: ["Attack of the Vine!"], bss: ["Inverted World Chronicle"], ygo: ["Pharaoh's Servant"], mtg: ["Murders at Karlov Manor"] };
const line = (id: string) => SITE.lines!.find((l) => l.id === id)!;
const game = (id: string): CardGame => ({
  cards: new Set((CARDS[id] ?? []).map(cardNameOf).filter((x): x is string => !!x)),
  sets: new Set((SETS[id] ?? []).flatMap(setNamesOf)),
  words: gameWords(line(id)),
});
const byTitle = (id: string, title: string, name: string, setName: string) => singleCardIn(title, "", { name, setName }, game(id));
const byLink = (id: string, slug: string, name: string, setName: string) => singleCardIn("", `https://shop.test/products/${slug}`, { name, setName }, game(id));

test("a title that opens with a card's name and then says what it came out of is that card", () => {
  const cases: [string, string, string, string, string][] = [
    ["fab", "Clash of Bravado [MPG015] (Mastery Pack Guardian)", "Mastery Pack Guardian Booster Pack", "Mastery Pack Guardian", "clash of bravado"],
    ["fab", "Big Blinder [MPW077] [Mastery Pack Warrior]", "Mastery Pack Warrior Booster Pack", "Mastery Pack Warrior", "big blinder"],
    ["fab", "Dusk Path Pilgrimage (Red) (MPW065) [Mastery Pack Warrior]", "Mastery Pack Warrior Booster Pack", "Mastery Pack Warrior", "dusk path pilgrimage"],
    ["fab", "Miraging Metamorph (Red) (AZS010) - Armory Deck: Zyggy", "Armory Deck: Zyggy", "Armory Deck: Zyggy", "miraging metamorph"],
    ["fab", "Alpha Rampage - History Pack Vol.1", "History Pack 1 Booster Pack", "History Pack Vol. 1", "alpha rampage"],
    ["fab", "Art of War [1HP366] [History Pack Vol.1]", "History Pack 1 Booster Pack", "History Pack Vol. 1", "art of war"],
    ["sve", 'Refined Metal Axe [EBP02-069] [Booster Pack "Legends Awaken"]', "Legends Awaken Booster Pack", "Legends Awaken", "refined metal axe"],
    ["sve", 'Axel\'s Gambit [EBP02-022OSR] [Booster Pack "Legends Awaken"] Foil', "Legends Awaken Booster Pack", "Legends Awaken", "axels gambit"],
    // A card with a kind of product in its own name.
    ["swu", "Howler Pack (144/272) (144/272) [Homeworlds]", "Homeworlds - Booster Pack", "Homeworlds", "howler pack"],
    ["ga", "Call the Pack (268) [Dawn of Ashes: Alter Edition]", "Dawn of Ashes Alter Edition Booster Pack", "Dawn of Ashes: Alter Edition", "call the pack"],
  ];
  for (const [id, title, name, setName, card] of cases) assert.equal(byTitle(id, title, name, setName), card, title);
});

test("a row without a title is read by its link", () => {
  const cases: [string, string, string, string, string][] = [
    ["gun", "gundam-tcg-amuro-ray-c-starter-deck-01-heroic-beginnings-st01", "Starter Deck 01: Heroic Beginnings", "Starter Deck 01: Heroic Beginnings", "amuro ray"],
    ["gun", "lockon-stratos-neil-c-starter-deck-07-celestial-drive-st07-nm-foil", "Starter Deck 07: Celestial Drive", "Starter Deck 07: Celestial Drive", "lockon stratos"],
    ["gun", "2026-gundam-card-game-tallgeese-iii-3-starter-deck-12-raging-onslaught-c-foil", "Starter Deck 12: Raging Onslaught", "Starter Deck 12: Raging Onslaught", "tallgeese iii"],
    ["gun", "zaku-iii-sleeves-store-tournament-winner-pack-02-gundam-promotional-cards-gcg-pr", "Store Tournament Winner Pack 02", "Gundam Promotional Cards", "zaku iii"],
    ["dg", "dan-yuki-digimon-story-time-stranger-promo-pack-p-digimon-promotion-cards-foil", "Time Stranger Promo Pack", "Time Stranger", "dan yuki"],
    ["fab", "concoct-agony-mastery-pack-assassin-mpa", "Mastery Pack Assassin Booster Pack", "Mastery Pack Assassin", "concoct agony"],
    ["lor", "with-a-few-good-friends-16-illumineers-quest-the-great-hunny-rescue", "Illumineer's Quest: The Great Hunny Rescue", "Attack of the Vine!", "with a few good friends"],
    ["ygo", "the-hallowed-azamina-2025-mega-pack-mp25", "2025 Mega-Pack Mega Pack", "2025 Mega-Pack", "the hallowed azamina"],
  ];
  for (const [id, slug, name, setName, card] of cases) assert.equal(byLink(id, slug, name, setName), card, slug);
});

test("a deck, a set or a pack that shares a card's name is not the card", () => {
  const titles: [string, string, string, string][] = [
    // The card on the deck's lid stands in front of the deck's whole name.
    ["mtg", "Isperia, Supreme Judge – First Flight - Starter Commander Deck - Magic: The Gathering", "Starter Commander Deck - First Flight", "Starter Commander Decks"],
    ["ga", "Zander, Blinding Steel Pantheon Deck (Radiant Origins)", "Radiant Origins Pantheon Deck - Zander, Blinding Steel", "Radiant Origins"],
    // The product is named after the card.
    ["mtg", "Avengers Assemble - Magic: The Gathering | Marvel Super Heroes Commander Deck", "Marvel Super Heroes Commander Deck - Avengers Assemble", "Marvel Super Heroes"],
    ["mtg", "Magic the Gathering: Star Trek [Beam Me Up Bundle]", "Star Trek - Beam Me Up Bundle", "Star Trek"],
    // The set is.
    ["lor", "Attack of the Vine! - Illumineer's Quest: The Great Hunny Rescue", "Illumineer's Quest: The Great Hunny Rescue", "Attack of the Vine!"],
    ["ff", "Final Fantasy TCG: Heavensward [Starter Set]", "Heavensward Starter Set", "Heavensward"],
    // The game's own name in front.
    ["cfv", "Cardfight!! Vanguard: overDress Advance of Intertwined Stars - Booster Pack", "Advance of Intertwined Stars Booster Pack", "Advance of Intertwined Stars"],
    ["fab", "Flesh and Blood - Mastery Pack Assassin Booster Pack", "Mastery Pack Assassin Booster Pack", "Mastery Pack Assassin"],
    ["cr", "CookieRun TCG: Legendary Cookie - Guardian Winds [Starter Deck]", "Guardian Winds Starter Deck", "Legendary Cookie"],
  ];
  for (const [id, title, name, setName] of titles) assert.equal(byTitle(id, title, name, setName), null, title);
  const links: [string, string, string, string][] = [
    ["fab", "armory-deck-olympia-prized-fighter", "Armory Deck: Olympia", "Armory Deck: Olympia"],
    ["mtg", "murder-at-karlov-manor-play-booster-pack", "Murders at Karlov Manor - Play Booster Pack", "Murders at Karlov Manor"],
    ["bss", "battle-spirits-saga-inverted-world-chronicle-generational-link-booster-box", "Generational Link Booster Box", "Inverted World Chronicle"],
    ["lor", "attack-of-the-vine-illumineers-quest-the-great-hunny-rescue", "Illumineer's Quest: The Great Hunny Rescue", "Attack of the Vine!"],
  ];
  for (const [id, slug, name, setName] of links) assert.equal(byLink(id, slug, name, setName), null, slug);
});

test("a box is never one card, and a link copied from an older listing says nothing", () => {
  assert.equal(byTitle("fab", "Alpha Rampage History Pack 1 Booster Box", "History Pack 1 Booster Pack", "History Pack Vol. 1"), null);
  assert.equal(byLink("gun", "amuro-ray-starter-deck-01-heroic-beginnings-display", "Starter Deck 01: Heroic Beginnings", "Starter Deck 01: Heroic Beginnings"), null);
  assert.equal(byLink("gun", "wing-gundam-zero-lr-newtype-rising-gd01-copy", "Newtype Rising Booster Pack", "Newtype Rising"), null);
  assert.equal(singleCardIn("", "", { name: "Newtype Rising Booster Pack", setName: "Newtype Rising" }, game("gun")), null);
});

test("names: what TCGplayer writes behind a card's name goes, a word shops open with is no card, a set is known by each half", () => {
  assert.equal(cardNameOf("Monkey.D.Luffy (001) (Alternate Art)"), "monkeydluffy");
  assert.equal(cardNameOf("Pikachu ex - 238/191"), "pikachu ex");
  assert.equal(cardNameOf("Flabébé"), "flabebe");
  for (const n of ["Restock", "Foil", "Pox", "Judge", "_____ Goblin"]) assert.equal(cardNameOf(n), null, n);
  assert.deepEqual([...new Set(setNamesOf("ME05: Pitch Black"))], ["me05 pitch black", "pitch black", "me05"]);
  assert.ok(gameWords(line("gun")).has("gundam"));
  assert.ok(!gameWords(line("gun")).has("card"));
});

test("the judge reads each product against its own game's cards, and says nothing for a game it has no names of", () => {
  const names = new Map<string, GameNames>([["gun", game("gun")]]);
  const deck = { id: 1, name: "Starter Deck 01: Heroic Beginnings", setId: 10 } as Product;
  const other = { id: 2, name: "Starter Deck 01: Heroic Beginnings", setId: 20 } as Product;
  const judge = singleCardJudge({ names, lines: SITE.lines!, lineOf: (p) => (p.setId === 10 ? "gun" : "dg"), setNameOf: () => "Starter Deck 01: Heroic Beginnings" });
  const url = "https://shop.test/products/amuro-ray-c-starter-deck-01-heroic-beginnings-st01";
  assert.equal(judge("", url, deck), "amuro ray");
  assert.equal(judge("", url, other), null);
});
