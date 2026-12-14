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
