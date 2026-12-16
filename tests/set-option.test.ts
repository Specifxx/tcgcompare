import assert from "node:assert/strict";
import test from "node:test";
import { setOptions } from "../src/lib/set-option";

const box = { id: 1, slug: "box", kind: "sealed" as const, name: "Box", sealedType: "Box", setId: 1 };
const pack = { ...box, id: 2, slug: "pack", name: "Pack", sealedType: "Pack" };
const other = { ...box, id: 3, slug: "new", name: "New box" };
const us = { market: "US" as const, source: "shop", currency: "USD", inStock: true, cents: 100 };
const uk = { ...us, market: "UK" as const, currency: "GBP" };

test("only unavailable markets get a link and another box wins over a pack", () => {
  const picks = setOptions(box, [us], [pack, other], id => [us, { ...uk, cents: id * 100 }, { ...uk, cents: id * 90 }], false);
  assert.deepEqual(picks, [{ slug: "new", name: "New box", market: "UK", cents: 270, preorder: false }]);
});
test("exclude stale, sold out, wrong currency, unpriced, ad and unrelated items", () => {
  assert.deepEqual(setOptions(box, [], [pack], () => [{ ...uk, stale: true }, { ...us, inStock: false }, { ...us, currency: "GBP" }, { ...us, cents: 0 }, { ...us, source: "amazon" }, { ...uk, source: "ebay" }], false), []);
  assert.deepEqual(setOptions(box, [], [box, { ...other, setId: 9 }, { ...pack, kind: "card" }, { ...pack, sealedType: "Insert" }], () => [us], false), []);
  assert.deepEqual(setOptions({ ...box, kind: "card" }, [], [pack], () => [us], false), []);
});
test("pre-orders are explicit and stale original prices allow a current alternative", () => {
  assert.equal(setOptions(box, [{ ...us, stale: true }], [pack], () => [us], true)[0].preorder, true);
  assert.equal(setOptions(box, [], [pack], () => [{ ...us, preorder: true }], false)[0].preorder, true);
});

test("a missing pack never routes to a box, case or display", () => {
  const bulk = ["Case", "Starter Deck Display", "Booster Box"].map((sealedType, i) => ({ ...other, id: i + 4, sealedType }));
  assert.deepEqual(setOptions(pack, [], bulk, () => [us], false), []);
  assert.deepEqual(setOptions(box, [], bulk.slice(0, 2), () => [us], false), []);
  const sleeve = { ...other, sealedType: "Sleeved Pack", slug: "sleeve" };
  assert.equal(setOptions(pack, [], [...bulk, sleeve], () => [us], false)[0].slug, "sleeve");
});
test("orderable now beats preorder, then compare prices within a format", () => {
  const cheap = { ...other, id: 4, slug: "cheap" };
  const picks = setOptions(box, [], [other, cheap, pack], id => [
    { ...us, cents: id === 4 ? 120 : 200 },
    { ...uk, preorder: id !== pack.id },
  ], false);
  assert.equal(picks.find(x => x.market === "US")?.slug, "cheap");
  assert.equal(picks.find(x => x.market === "UK")?.slug, "pack");
});
