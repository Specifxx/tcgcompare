import { test } from "node:test";
import assert from "node:assert/strict";
import { ebayFeeCents, keepCents, tcgplayerFeeCents } from "@/lib/selling-fees";

test("fees on a US$25 sale with US$1 shipping match the published rates", () => {
  // 26.00 * (0.1075 + 0.025) + 0.30 = 3.745 -> 3.75 ; 26.00 * 0.1325 + 0.40 = 3.845 -> 3.85
  assert.equal(tcgplayerFeeCents(2500, 100), 375);
  assert.equal(ebayFeeCents(2500, 100), 385);
  assert.deepEqual(keepCents(2500, 100), { tcgplayer: 2225, ebay: 2215 });
});

test("eBay's lower rate above US$7,500 applies only to the excess", () => {
  assert.equal(ebayFeeCents(800000, 0), Math.round(750000 * 0.1325 + 50000 * 0.0235 + 40));
});
