// eBay prices only from this site's own pass (owner, 2026-12-09), and never a store, the cheapest or a "Cheapest in" box.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { priceRows } from "@/lib/price-rows";
import { decodeEntry, summarize } from "@/lib/price-store";
import { ebayPriceVerdict } from "@/lib/ebay-prices";
import type { Offer } from "@/lib/site-types";

const offer = (source: string, cents: number, market: Offer["market"] = "AU"): Offer => ({ source, market, currency: "AUD", cents, inStock: true, url: `https://${source}.example/p`, title: "", shippingCents: 0 });

test("eBay and Amazon are never the cheapest row, but eBay is pinned first", () => {
  const rows = priceRows([offer("ebay", 63995), offer("amazon", 60000), offer("gamesempire", 69995), offer("cardcastle", 71000)], "AU");
  assert.equal(rows.cheapest?.source, "gamesempire");
  assert.equal(rows.pinned[0]?.source, "ebay");
  assert.equal(priceRows([offer("ebay", 63995)], "AU").cheapest, null);
});

test("an eBay offer in a stored entry is read back (with its postage and check time)", () => {
  const e = decodeEntry({ t: {}, o: [["ebay", 63995, 1, "https://www.ebay.com.au/itm/1", "", 500, "AU", "2026-12-09T10:00:00Z"], ["gamesempire", 69995, 1, "p"]] as never, c7: null, c30: null });
  const eb = e.offers.find((o) => o.source === "ebay");
  assert.equal(eb?.shippingCents, 500);
  assert.equal(eb?.checkedAt, "2026-12-09T10:00:00Z");
});

test("the summary: eBay is never a store's cheapest or counted as a store, but its own cheapest listing is kept apart", () => {
  const s = summarize({ tcg: {}, offers: [offer("ebay", 63995), offer("amazon", 60000), offer("gamesempire", 69995)], change7d: null, change30d: null });
  assert.ok(s.b.every((t) => t[0] !== "ebay" && t[0] !== "amazon"));
  assert.equal(s.e?.length, 1);
  assert.equal(s.n, 2);
});

test("the import takes eBay rows only from its own state, never a sister's eBay listing", () => {
  const src = fs.readFileSync(path.join(process.cwd(), "scripts/import-all.ts"), "utf8");
  assert.doesNotMatch(src, /sisterEbay/);
  assert.match(src, /ebayState\[p\.id\]/);
});

test("the ops check: red for an eBay price with no pass of ours, without postage, too old, or over the cap", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ebayp-"));
  fs.mkdirSync(path.join(dir, "prices"));
  const write = (o: unknown[]) => fs.writeFileSync(path.join(dir, "prices", "1.json"), JSON.stringify({ "9": { t: {}, o } }));
  const at = "2026-12-09T12:00:00Z";
  const pass = { day: "2026-12-09", calls: 1000, budget: 4600 };
  write([["shop", 100, 1, "p"]]);
  assert.equal(ebayPriceVerdict(dir, { updatedAt: at, ebay: null }).status, "ok");
  write([["ebay", 90, 1, "https://www.ebay.com/itm/1", "", 500, "US", "2026-12-09T10:00:00Z"]]);
  assert.equal(ebayPriceVerdict(dir, { updatedAt: at, ebay: null }).status, "fail");
  assert.equal(ebayPriceVerdict(dir, { updatedAt: at, ebay: pass }).status, "ok");
  write([["ebay", 90, 1, "https://www.ebay.com/itm/1", "", null, "US", "2026-12-09T10:00:00Z"]]);
  assert.equal(ebayPriceVerdict(dir, { updatedAt: at, ebay: pass }).status, "fail");
  write([["ebay", 90, 1, "https://www.ebay.com/itm/1", "", 500, "US", "2026-12-07T10:00:00Z"]]);
  assert.equal(ebayPriceVerdict(dir, { updatedAt: at, ebay: pass }).status, "fail");
  write([]);
  assert.equal(ebayPriceVerdict(dir, { updatedAt: at, ebay: { ...pass, calls: 4700 } }).status, "fail");
});
