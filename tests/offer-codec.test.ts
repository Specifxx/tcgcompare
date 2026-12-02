// The stale flag and last-checked time survive the on-disk tuple (owner, 2026-12-02: keep expired TCGplayer
// data with its last-checked time instead of an empty row). This site carries no eBay prices.
import { test } from "node:test";
import assert from "node:assert/strict";
import { encodeOffer, decodeOffer } from "../src/lib/offer-codec";
import type { Offer } from "../src/lib/site-types";

test("a live TCGplayer offer round-trips without a stale flag", () => {
  const t = encodeOffer({ source: "tcgplayer", market: "US", currency: "USD", cents: 900, inStock: true, url: "https://www.tcgplayer.com/product/1", title: "", shippingCents: null });
  assert.ok(t);
  const back = decodeOffer(t!);
  assert.equal(back?.inStock, true);
  assert.equal(back?.stale, undefined);
  assert.equal(back?.checkedAt, undefined);
});

test("a stale TCGplayer offer round-trips with its last-checked time", () => {
  const t = encodeOffer({ source: "tcgplayer", market: "US", currency: "USD", cents: 900, inStock: false, stale: true, checkedAt: "2026-11-26T08:00:00.000Z", url: "https://www.tcgplayer.com/product/1", title: "", shippingCents: null });
  assert.ok(t);
  assert.equal(t![7], "2026-11-26T08:00:00.000Z", "checkedAt is the tuple's eighth element");
  const back = decodeOffer(t!);
  assert.equal(back?.stale, true);
  assert.equal(back?.checkedAt, "2026-11-26T08:00:00.000Z");
});
