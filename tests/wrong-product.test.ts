// A listing that is part of a box (half, a pack count the product does not have) or another language's box is refused
// under the product's id. Titles and handles are the live ones from TCG Prices (2026-12-14, Booster Box Index).
import assert from "node:assert/strict";
import { test } from "node:test";
import { wrongProductReason } from "../src/lib/import/wrong-product";

const shop = (slug: string) => `https://store.example/products/${slug}`;

test("a half box under the whole box's id is refused", () => {
  assert.equal(
    wrongProductReason("Pokemon TCG Delta Reign Half Booster Box", shop("podelta-reign-half-booster-box"), "Delta Reign Booster Box"),
    "half-box",
  );
});

test("an 18-pack box under a 36-pack box's id is refused", () => {
  assert.equal(
    wrongProductReason(
      "Pokemon TCG ME05 Mega Evolution Pitch Black 18-Pack Booster Box",
      shop("pokemon-tcg-me05-mega-evolution-pitch-black-18-pack-booster-box"),
      "Pitch Black Booster Box",
    ),
    "part-box-18",
  );
});

test("a German 18er display under a booster box's id is refused", () => {
  assert.equal(
    wrongProductReason("Pokemon Paradox Rift 18er Display", shop("pokemon-paradox-rift-18er-display"), "Paradox Rift Booster Box"),
    "part-box-18",
  );
});

test("a Chinese box under the English box's id is refused", () => {
  assert.equal(
    wrongProductReason(
      "Riftbound Origins Slim Booster Box Chinesische Version 24 Boosterpacks",
      shop("riftbound-origins-slim-booster-box-chinesische-version"),
      "Riftbound Origins Booster Box",
    ),
    "other-language",
  );
});

test("the full box, a bundle and a box that names its own count are still accepted", () => {
  assert.equal(wrongProductReason("Pitch Black Booster Box", shop("pitch-black-booster-box"), "Pitch Black Booster Box"), null);
  assert.equal(
    wrongProductReason("Pokemon TCG ME05 Pitch Black 36 Pack Booster Box", shop("pokemon-tcg-me05-pitch-black-36-pack-booster-box"), "Pitch Black Booster Box"),
    null,
  );
  assert.equal(wrongProductReason("Delta Reign Booster Bundle 6 Packs", shop("delta-reign-booster-bundle"), "Delta Reign Booster Bundle"), null);
  // A product whose own name carries the count (the printed 18 pack box) keeps its 18-pack listing.
  assert.equal(
    wrongProductReason("Mega Evolution Perfect Order 18 Pack Booster Box", shop("perfect-order-18-pack-booster-box"), "Perfect Order 18 Pack Booster Box"),
    null,
  );
});

test("no product name, no judgement", () => {
  assert.equal(wrongProductReason("Half Booster Box", shop("half-booster-box"), undefined), null);
});

test("One Piece Japanese and French boxes filed under the English box (Reddit batch, 2026-12-17)", () => {
  const box = "The Dominance of God Booster Box";
  assert.equal(wrongProductReason("One Piece TCG: The World's Strongest Warriors [OP-18 J] Booster Box", shop("one-piece-tcg-the-worlds-strongest-warriors-op-18-j-booster-box"), box), "other-language");
  assert.equal(wrongProductReason("One Piece The Dominance of God Display", shop("one-piece-the-dominance-of-god-display-japanisch"), box), "other-language");
  assert.equal(wrongProductReason("OP-16 Booster Box One Piece The Time of Battle", shop("op-16-booster-box-one-piece-the-time-of-battle-japones"), "The Time of Battle Booster Box"), "other-language");
  assert.equal(wrongProductReason("Display La Domination de Dieu OP18", shop("display-la-domination-de-dieu-op18-jp"), box), "other-language");
  assert.equal(wrongProductReason("Deck One Piece ST34", shop("deck-one-piece-st34-fr"), "Starter Deck 34: PURPLE Charlotte Katakuri"), "other-language");
  assert.equal(wrongProductReason("One Piece OP-18 Booster Box", shop("one-piece-op-18-booster-box-english"), box), null);
  assert.equal(wrongProductReason("OP18 The Dominance of God Booster Box", shop("op18-the-dominance-of-god-booster-box-free-shipping"), box), null);
  // Not another language: Magic's Traditional Foil, and a title that says English over a copied handle.
  assert.equal(wrongProductReason("Secret Lair Drop: OMG Kitties! - Traditional Foil Edition", shop("secret-lair-drop-omg-kitties-traditional-foil-edition"), "Secret Lair Drop: OMG KITTIES! - Traditional Foil Edition"), null);
  assert.equal(wrongProductReason("Pokémon TCG - Elite Trainer Box Pitch Black (Inglés)", shop("pokemon-tcg-elite-trainer-box-pitch-black-ingles-espanol"), "Pitch Black Elite Trainer Box"), null);
  // A Spanish box under an English title: the handle says so.
  assert.equal(wrongProductReason("Pokémon TCG: Pitch Black Elite Trainer Box", shop("pokemon-tcg-mega-evolution-oscuridad-absoluta-elite-trainer-box-spanish"), "Pitch Black Elite Trainer Box"), "other-language");
});

test("a link that says it is a single card is refused under the deck's id", () => {
  assert.equal(wrongProductReason("", shop("sinanju-lr-starter-deck-03-zeons-rush-single-card"), "Starter Deck 03: Zeon's Rush"), "single-card");
  assert.equal(wrongProductReason("", shop("starter-deck-03-zeons-rush"), "Starter Deck 03: Zeon's Rush"), null);
});
