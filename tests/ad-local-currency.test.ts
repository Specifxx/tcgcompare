// Owner, 2026-12-10: "the TCG banner ad prices are in usd but must change [with the] region switch". TCGplayer's ad tiles (rails,
// phone strips, inline block, dock, the card page's strip) show the visitor's own currency, converted from TCGplayer's US$ at the
// import's day rate (meta.json fx, handed down by the layout through PrefsProvider), marked ≈ (lib/ad-price.ts).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { tcgAdPrice } from "../src/lib/ad-price";

const fx = { USD: 1, AUD: 1.5, GBP: 0.8, CAD: 1.4, EUR: 0.9, SGD: 1.3 };

test("the US sees TCGplayer's own US$ price, unmarked", () => {
  assert.equal(tcgAdPrice(12345, "US", fx), "$123.45");
});

test("every other market sees its own currency, converted and marked ≈", () => {
  assert.equal(tcgAdPrice(10000, "AU", fx), "≈A$150.00");
  assert.equal(tcgAdPrice(10050, "UK", fx), "≈£80.40");
  assert.equal(tcgAdPrice(10050, "CA", fx), "≈C$140.70");
  assert.equal(tcgAdPrice(10050, "EU", fx), "≈€90.45");
  assert.equal(tcgAdPrice(10050, "SG", fx), "≈S$130.65");
});

test("without a rate the tile keeps the real US$ price, labelled US$", () => {
  assert.equal(tcgAdPrice(12345, "AU", undefined), "US$123.45");
  assert.equal(tcgAdPrice(12345, "AU", { USD: 1 }), "US$123.45");
});

test("the layout hands the day's rates to the client; no TCGplayer ad says US$ any more", () => {
  assert.match(readFileSync("src/app/layout.tsx", "utf8"), /<PrefsProvider fx=\{meta\(\)\?\.fx \?\? \{\}\}>/);
  for (const f of ["GutterAds", "PhoneTcgAds", "PhoneTopAd", "DockAds", "PhoneDock", "InlineAds", "CardAds"]) {
    const p = `src/components/${f}.tsx`;
    if (!existsSync(p)) continue;
    const s = readFileSync(p, "utf8");
    assert.ok(!/`US\$\{money\(t\.cents/.test(s), `${f} still prefixes US$`);
    assert.ok(!/prices in US\$|Prices in US\$|· US\$<|in US\$"/.test(s), `${f} still says US$`);
  }
});
