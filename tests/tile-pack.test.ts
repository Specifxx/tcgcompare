import test from "node:test";
import assert from "node:assert/strict";
import { packTile, unpackTile } from "../src/lib/tile-pack";
import { packPhoto, unpackPhoto } from "../src/lib/pack";

test("a product card survives the trip as one line", () => {
  const full = { slug: "op18-booster-box", name: "The Dominance of God Booster Box", alt: "The Dominance of God Booster Box", sub: "OP18", img: "https://tcgplayer-cdn.tcgplayer.com/product/712901_400w.jpg", k: "box", lc: "2026-11-20|15987|137|0|op|24833|6", kase: "op18-case", open: true, pre: true, unit: "137 stores", price: "$159.87" };
  assert.deepEqual(unpackTile(packTile(full)), full);
  const bare = { slug: "x", name: "A ^ odd name", alt: "A ^ odd name", img: null, open: false, pre: false, unit: "0 stores", price: "n/a" };
  const back = unpackTile(packTile(bare));
  assert.equal(back.name, "A   odd name", "the separator never splits a name");
  assert.equal(back.img, null);
  assert.equal(back.open, false);
  assert.equal(back.sub, undefined);
});

test("a TCGplayer photo is sent as its id, any other photo whole", () => {
  assert.equal(packPhoto("https://tcgplayer-cdn.tcgplayer.com/product/5_400w.jpg"), "5");
  assert.equal(unpackPhoto("5"), "https://tcgplayer-cdn.tcgplayer.com/product/5_400w.jpg");
  const shop = "https://cdn.shopify.com/a.jpg";
  assert.equal(unpackPhoto(packPhoto(shop)), shop);
  assert.equal(unpackPhoto(""), null);
});
