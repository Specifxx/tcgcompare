// Which TCGplayer product a sealed sister's product is (DexCompare, MTG Compare): by the id in its photo, and where a photo
// is another product's or a shop's own, by TCGplayer's own price row on that product. Never by a title. The cases are
// DexCompare's of 22 December 2026, when its split pages became one page each.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { loadSisterOffers, SISTERS, tcgIdsOfProducts } from "@/lib/import/sisters";

const photo = (id: number) => `https://tcgplayer-cdn.tcgplayer.com/product/${id}_in_1000x1000.jpg`;
const shopPhoto = "https://cdn.shopify.com/s/files/1/0001/products/box.jpg";
const row = (productId: string, id: number) => ({ productId, store: "tcgplayer", url: `https://www.tcgplayer.com/product/${id}/pokemon-x` });
const shop = (productId: string) => ({ productId, store: "goodshop", url: "https://goodshop.com/products/x" });
const read = (products: { id: string; imageUrl?: string | null }[], offers: { productId: string; store: string; url: string }[]) =>
  Object.fromEntries(tcgIdsOfProducts(products, offers));

test("a photo two products carry is the product's that TCGplayer's own row stands on", () => {
  // The page of one mini tin still had the photo of the Sam's Club four-pack, so one tin's US$29.99 was the four-pack's price here.
  const products = [{ id: "mini-tin", imageUrl: photo(735958) }, { id: "mini-tin-4-pack", imageUrl: photo(735958) }];
  assert.deepEqual(read(products, [shop("mini-tin"), row("mini-tin-4-pack", 735958)]), { "mini-tin-4-pack": 735958 });
});

test("a photo is not the product's when TCGplayer's row of that id stands on another one", () => {
  const products = [{ id: "random-version", imageUrl: photo(671250) }, { id: "charizard-x", imageUrl: shopPhoto }];
  assert.deepEqual(read(products, [shop("random-version"), row("charizard-x", 671250)]), { "charizard-x": 671250 });
});

test("a product on a shop's photo is read by its own TCGplayer row", () => {
  const products = [{ id: "flowing-fists-case", imageUrl: shopPhoto }, { id: "no-photo", imageUrl: null }, { id: "no-row", imageUrl: shopPhoto }];
  assert.deepEqual(read(products, [row("flowing-fists-case", 735044), row("no-photo", 735067), shop("no-row")]), {
    "flowing-fists-case": 735044,
    "no-photo": 735067,
  });
});

test("a photo with no TCGplayer row anywhere names its product, and prices neither of two", () => {
  assert.deepEqual(read([{ id: "a", imageUrl: photo(1) }, { id: "b", imageUrl: photo(2) }, { id: "c", imageUrl: photo(2) }], [shop("a")]), { a: 1 });
});

test("a product keeps its photo's id beside a row of TCGplayer's other version of it", () => {
  // TCGplayer sells the Chilling Reign Elite Trainer Box as two products; the sister has one page for both.
  assert.deepEqual(read([{ id: "etb", imageUrl: photo(236260) }], [row("etb", 236261)]), { etb: 236260 });
});

test("rows that disagree say nothing", () => {
  // Two ids on one product, one id on two products, and an id two products would both take.
  assert.deepEqual(read([{ id: "a", imageUrl: shopPhoto }], [row("a", 1), row("a", 2)]), {});
  assert.deepEqual(read([{ id: "a", imageUrl: shopPhoto }, { id: "b", imageUrl: shopPhoto }], [row("a", 1), row("b", 1)]), {});
  assert.deepEqual(read([{ id: "a", imageUrl: photo(1) }, { id: "b", imageUrl: photo(1) }], [row("a", 1), row("b", 1)]), {});
  // A row that is no TCGplayer product link is no row.
  assert.deepEqual(read([{ id: "a", imageUrl: shopPhoto }], [{ productId: "a", store: "tcgplayer", url: "https://www.tcgplayer.com/search/pokemon/product?q=x" }]), {});
});

test("the import prices the four-pack from the four-pack's shops, never from the single tin's", () => {
  const now = new Date("2026-12-22T06:00:00Z");
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "sis-"));
  const dir = path.join(root, "mtgcompare");
  fs.mkdirSync(path.join(dir, "data/public"), { recursive: true });
  fs.mkdirSync(path.join(dir, "src/data"), { recursive: true });
  const stores = ["tins", "packs", "cases"].map((key) => ({ key, name: key, base: `https://${key}.com`, market: "US" }));
  fs.writeFileSync(path.join(dir, "src/data/stores.json"), JSON.stringify(stores));
  fs.writeFileSync(path.join(dir, "data/public/meta.json"), JSON.stringify({ generatedAt: "2026-12-22T04:00:00Z", seen: {} }));
  fs.writeFileSync(
    path.join(dir, "data/public/products.json"),
    JSON.stringify([
      { id: "p1", imageUrl: photo(735958) },
      { id: "p2", imageUrl: photo(735958) },
      { id: "p3", imageUrl: shopPhoto },
    ]),
  );
  const offer = (productId: string, store: string, priceCents: number) => ({ productId, store, market: "US", url: `https://${store}.com/products/x`, priceCents, inStock: true });
  fs.writeFileSync(
    path.join(dir, "data/public/offers.json"),
    JSON.stringify([
      offer("p1", "tins", 1499),
      offer("p2", "packs", 5999),
      offer("p3", "cases", 94995),
      { ...row("p2", 735958), market: "US", priceCents: 5291, inStock: true },
      { ...row("p3", 735044), market: "US", priceCents: 98559, inStock: true },
    ]),
  );
  const r = loadSisterOffers(root, now, SISTERS.filter((s) => s.id === "mtg"));
  assert.equal(r.status.mtg.ok, true);
  assert.deepEqual(r.offers.get(735958)!.map((o) => [o.source, o.cents]), [["packs", 5999]]);
  assert.deepEqual(r.offers.get(735044)!.map((o) => [o.source, o.cents]), [["cases", 94995]]);
});
