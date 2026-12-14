import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { beforeTax, BOX_MARKETS, buildBoxes, indexOf, offerCounts, type BoxIn, type BoxMarket, type BoxOfferIn } from "../src/lib/box-index";
import { boxEditions } from "../src/lib/box-index-store";

// The Booster Box Index (DECISIONS.md "The Booster Box Index", 2026-12-14): the same box in seven markets, stores only,
// the one labelled "≈" conversion on the site, frozen editions.
const FX = { CAD: 1.4, EUR: 0.9, SGD: 1.3, AUD: 1.5, GBP: 0.8, NZD: 1.8 };
const CUR: Record<BoxMarket, string> = { US: "USD", CA: "CAD", EU: "EUR", SG: "SGD", AU: "AUD", UK: "GBP", NZ: "NZD" };
const off = (market: BoxMarket, usd: number, extra: Partial<BoxOfferIn> = {}): BoxOfferIn => ({
  market, currency: CUR[market], cents: Math.round(usd * 100 * (market === "US" ? 1 : FX[CUR[market] as keyof typeof FX])), store: `s-${market}`, url: "https://x.test/products/box", inStock: true, ...extra,
});
const box = (offers: BoxOfferIn[], extra: Partial<BoxIn> = {}): BoxIn => ({ id: 1, name: "Box", slug: "box", game: "G", gameSlug: "g", set: "S", releasedOn: "2026-01-01", offers, ...extra });
const all = (usd = 100) => BOX_MARKETS.map((m) => off(m, usd));

test("only an in-stock store listing of the standard box counts", () => {
  assert.equal(offerCounts(off("US", 100)), true);
  assert.equal(offerCounts(off("US", 100, { inStock: false })), false);
  assert.equal(offerCounts(off("US", 100, { preorder: true })), false);
  assert.equal(offerCounts(off("US", 100, { stale: true })), false);
  assert.equal(offerCounts(off("US", 100, { currency: "CAD" })), false, "a store charging another currency than its market's");
  for (const h of ["podelta-reign-half-booster-box", "pitch-black-18-pack-booster-box", "pokemon-paradox-rift-18er-display", "riftbound-origins-slim-booster-box-chinesische-version", "x-booster-box-pre-order", "x-booster-box-case"])
    assert.equal(offerCounts(off("SG", 100, { url: `https://s.test/products/${h}?variant=1` })), false, h);
  assert.equal(offerCounts(off("US", 100, { url: "https://s.test/products/pokemon-tcg-japanese-heat-wave-arena-booster-box?variant=1" })), true);
});

test("a box needs a price in all seven markets, is released, and passes the 60-167% guard", () => {
  assert.equal(buildBoxes([box(all())], "2026-12-14", FX).length, 1);
  assert.equal(buildBoxes([box(all().filter((o) => o.market !== "NZ"))], "2026-12-14", FX).length, 0);
  assert.equal(buildBoxes([box(all(), { releasedOn: "2027-01-30" })], "2026-12-14", FX).length, 0, "not out yet");
  const wild = all().map((o) => (o.market === "SG" ? off("SG", 50) : o));
  assert.equal(buildBoxes([box(wild)], "2026-12-14", FX).length, 0, "half the median is a wrong listing");
  const cheapest = buildBoxes([box([...all(), off("US", 90, { store: "cheap" })])], "2026-12-14", FX)[0];
  assert.equal(cheapest.prices.US.cents, 9000);
  assert.equal(cheapest.prices.US.store, "cheap");
  assert.equal(cheapest.prices.US.stores, 2);
});

test("the index is the median of each box against its own US price; tax comes out at the single national rate", () => {
  const a = buildBoxes([box(BOX_MARKETS.map((m) => off(m, m === "NZ" ? 120 : 100)), { id: 1 }), box(BOX_MARKETS.map((m) => off(m, m === "NZ" ? 130 : 100)), { id: 2 }), box(BOX_MARKETS.map((m) => off(m, m === "NZ" ? 110 : 100)), { id: 3 })], "2026-12-14", FX);
  assert.equal(indexOf(a, "US", FX), 100);
  assert.equal(indexOf(a, "NZ", FX), 120);
  assert.equal(beforeTax(115, "NZ"), 100);
  assert.equal(beforeTax(110, "EU"), null, "no single euro-area rate");
  assert.equal(beforeTax(100, "US"), null);
});

test("editions are frozen files with their own rates; the conversion stays on the index pages", () => {
  for (const e of boxEditions()) {
    assert.match(e.id, /^\d{4}-\d{2}$/);
    assert.ok(e.fx.date && e.fx.perUsd.NZD, `${e.id} carries its rates`);
    for (const b of e.boxes) assert.deepEqual(Object.keys(b.prices).sort(), [...BOX_MARKETS].sort());
  }
  const users = ["src/app", "src/components", "src/lib"].flatMap((d) => fs.readdirSync(d, { recursive: true, withFileTypes: false }).map((f) => `${d}/${f}`))
    .filter((f) => /\.tsx?$/.test(f) && fs.readFileSync(f, "utf8").includes("@/lib/box-index\""));
  for (const f of users) assert.match(f, /booster-box-index|box-index|sitemap\.ts|the-spread\/page\.tsx/, `${f} must not show the index's converted prices`);
});
