// eBay rows come only from sellers in the visitor's own country, with postage eBay states (visitor feedback on
// WargameCompare, 2026-10-31: overseas sellers' postage made "a lot of wasted clicks").
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Product, SetInfo } from "@/lib/site-types";
import { endUserContext, pickBest, searchFilter, searchParams, useSetEditions, type ItemSummary } from "@/lib/import/ebay";
import { LINES } from "@/lib/lines";
import { decodeOffer } from "@/lib/offer-codec";

const product: Product = { id: 1, slug: "x", name: "Card 1", kind: "card", setId: 1, number: "1/204", rarity: "Rare", attrs: {}, sealedType: null, image: null, tcgUrl: "", printings: [] };

test("the search asks for local sellers and gives eBay the buyer's location", () => {
  assert.equal(searchFilter("AU", 40), "buyingOptions:{FIXED_PRICE},price:[24..120],priceCurrency:AUD,itemLocationCountry:AU,deliveryCountry:AU");
  assert.equal(searchFilter("UK", null), "buyingOptions:{FIXED_PRICE},itemLocationCountry:GB,deliveryCountry:GB");
  assert.match(endUserContext("US", "site-1"), /^affiliateCampaignId=\d+,affiliateReferenceId=site-1,contextualLocation=country%3DUS%2Czip%3D64101$/);
});

test("a game sold in Japanese under the same names is asked for in English, by eBay's own language field; no other game is", () => {
  const sets = LINES.map((l, i): SetInfo => ({ id: 100 + i, line: l.id, name: "Set", code: "", slug: l.id, releasedOn: null, productCount: 1, upcoming: false }));
  useSetEditions(sets);
  const box = (setId: number): Product => ({ ...product, name: "Set Booster Box", kind: "sealed", setId, number: null, rarity: null, sealedType: "Booster Box" });
  const asked = sets.filter((s) => searchParams(box(s.id), "US", 100).has("aspect_filter")).map((s) => s.line);
  assert.deepEqual(asked.sort(), ["dg", "fw", "gun", "op", "ua"]);
  const q = searchParams(box(sets.find((s) => s.line === "op")!.id), "US", 100);
  // eBay wants the category in both places (Browse API, aspect_filter).
  assert.equal(q.get("category_ids"), "2536");
  assert.equal(q.get("aspect_filter"), "categoryId:2536,Language:{English}");
  assert.equal(q.get("filter"), searchFilter("US", 100));
  assert.equal(q.get("q"), "one piece card game Set Booster Box");
  useSetEditions([]);
});

test("an overseas seller, an unstated postage or postage in another currency is never a row", () => {
  const it = (over: Partial<ItemSummary>): ItemSummary => ({ title: "Card 1", price: { value: "40.00", currency: "AUD" }, itemWebUrl: "https://www.ebay.com.au/itm/1", ...over });
  assert.equal(pickBest(product, "AU", [it({ itemLocation: { country: "CN" }, shippingOptions: [{ shippingCost: { value: "0.00" } }] })]), null);
  assert.equal(pickBest(product, "AU", [it({ itemLocation: { country: "AU" } })]), null, "no shipping option");
  assert.equal(pickBest(product, "AU", [it({ itemLocation: { country: "AU" }, shippingOptions: [{}] })]), null, "calculated postage");
  assert.equal(pickBest(product, "AU", [it({ itemLocation: { country: "AU" }, shippingOptions: [{ shippingCost: { value: "5.00", currency: "USD" } }] })]), null);
});

test("a stored eBay row without a stated postage is not shown", () => {
  assert.equal(decodeOffer(["ebay", 4000, 1, "https://www.ebay.com/itm/1", "", null, "US"]), null);
  assert.equal(decodeOffer(["ebay", 4000, 1, "https://www.ebay.com/itm/1", "", 500, "US"])?.shippingCents, 500);
  assert.ok(decodeOffer(["tcgplayer", 4000, 1, "https://www.tcgplayer.com/product/1", "", null, "US"]), "TCGplayer's row is not eBay's");
});
