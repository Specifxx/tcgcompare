import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isBoosterName, sealedTypeOf } from "../src/lib/import/tcgcsv";

test("a Commander Deck Case is a sealed case of decks, a deck case is an accessory", () => {
  assert.equal(sealedTypeOf("Star Trek Commander Deck Case"), "Case");
  assert.equal(sealedTypeOf("Star Trek Commander Deck Case (Collector's Edition)"), "Case");
  assert.equal(sealedTypeOf("Nauctis: The Sunken Realm Commander Deck Case"), "Case");
  assert.equal(sealedTypeOf("Ultra PRO Deck Case - Charizard"), "Insert");
  assert.equal(sealedTypeOf("Gamegenic Deck Case 100+"), "Insert");
  assert.equal(sealedTypeOf("Dragon Shield Deck Box"), "Insert");
});

test("a display of decks named between the two words is a deck display, never a booster box (2026-11-29)", () => {
  for (const n of [
    "Starter Deck 37: The Desert Princess and the Pirates Display",
    "Starter Deck 11: Aquatic Assault Display",
    "Unleashed - Champion Deck (Vex) Display",
    "Radiance - Showdown Decks: Evelynn vs Seraphine Display",
    "DANDADAN Trial Deck+ Display",
    "Set Sail Deck Set Display",
    "Challenger Series Deck: Street Fighter 6 Display",
    "Starter Decks Assortment 2: Legendary Cookie Display",
  ]) assert.equal(sealedTypeOf(n), "Deck Display", n);
  // Still what they were.
  assert.equal(sealedTypeOf("Starter Decks Assortment 1 Display Case"), "Case");
  assert.equal(sealedTypeOf("Rubeusdramon Starter Deck Display"), "Deck Display");
  assert.equal(sealedTypeOf("OP-13 Carrying on His Will Booster Display"), "Booster Box");
  assert.equal(sealedTypeOf("Romance Dawn Booster Box Display"), "Booster Box");
  assert.equal(sealedTypeOf("Starter Deck 37: The Desert Princess and the Pirates"), "Starter Deck");
  // A shop's display of another kind with "deck" in its name keeps that kind.
  assert.equal(sealedTypeOf("Yu-Gi-Oh! Structure Deck Tin Display"), "Tin");
  assert.equal(sealedTypeOf("Starter Deck Bundle Display"), "Bundle");
});

test("deck displays have their own sealed hub and fill the home shelf", async () => {
  const { SEALED_ORDER, SEALED_PLURAL, sealedHref } = await import("../src/lib/hubs");
  assert.ok(SEALED_ORDER.includes("Deck Display"));
  assert.equal(SEALED_PLURAL["Deck Display"], "Deck displays");
  assert.equal(sealedHref("Deck Display"), "/sealed/deck-display");
  const { kindsPhrase } = await import("../src/lib/hub-snippet");
  assert.match(kindsPhrase(["Deck Display"]) ?? "", /Decks/);
});

test("a booster TCGplayer gives a card's rarity is still sealed, a single is not (2026-12-22)", () => {
  for (const n of ["Chromatic Ascension Booster Pack", "Flowing Fists Sleeved Booster Pack", "Chromatic Ascension Booster Box", "Chromatic Ascension Booster Box Case"])
    assert.equal(isBoosterName(n), true, n);
  for (const n of ["Fire Energy (Prize Pack Series 6)", "Pikachu (Booster Pack Promo)", "Mystery Booster", "Booster Tutor", "Nexus Night Promo Pack", "Leader Pack"])
    assert.equal(isBoosterName(n), false, n);
  // The importer drops the rarity only for a listing with no card number.
  assert.match(readFileSync("src/lib/import/tcgcsv.ts", "utf8"), /isCard \|\| !isBoosterName\(p\.name\)/);
});
