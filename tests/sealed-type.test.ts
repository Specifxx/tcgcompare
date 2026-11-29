import { test } from "node:test";
import assert from "node:assert/strict";
import { sealedTypeOf } from "../src/lib/import/tcgcsv";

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
});
