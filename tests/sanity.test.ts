import { test } from "node:test";
import assert from "node:assert/strict";
import { storePriceTrusted, ebayReferenceUsd, ebayTrusted, ebayBand, ebayBandOf, tcgplayerOfferCents, launchReferenceCents, heldLaunchReference, heldCentsFor, nextLaunchRefs, LAUNCH_REF_HOLD_H } from "@/lib/import/sanity";

test("a TCGplayer low under half the market shows the market price", () => {
  // Hyperia City booster box, 2026-10-27: low $1.00, market $150.67.
  assert.equal(tcgplayerOfferCents([100], 15067), 15067);
  assert.equal(tcgplayerOfferCents([13999], 15067), 13999);
  assert.equal(tcgplayerOfferCents([], 15067), 15067);
  assert.equal(tcgplayerOfferCents([500], null), 500);
  assert.equal(tcgplayerOfferCents([1], 15), 1);
  assert.equal(tcgplayerOfferCents([], null), null);
});

test("eBay rows need a reference and must sit within 0.25x-4x of it", () => {
  // Stardust Trails booster pack, 2026-10-27: no TCGplayer price, stores ~$5-12,
  // eBay rows at $74-$129 were booster boxes.
  const ref = ebayReferenceUsd(null, [12, 5.5, 6.65].map((d) => d * 100));
  assert.equal(ref, 550);
  assert.equal(ebayTrusted(8263, ref), false);
  assert.equal(ebayTrusted(700, ref), true);
  assert.equal(ebayTrusted(700, null), false);
  assert.equal(ebayReferenceUsd(15067, [100]), 15067);
});

test("a cheap product's store price far above it is another product (a pack at the box's price)", () => {
  assert.equal(storePriceTrusted(10999, 219, 0.5), false); // bescards pack at US$109.99 vs a US$2.19 pack
  assert.equal(storePriceTrusted(499, 219, 0.5), true); // a normal single-pack ask
  assert.equal(storePriceTrusted(1500, 219, 0.5), true);
  assert.equal(storePriceTrusted(50, 219, 0.5), true); // a cent-level low on a cheap product stays
  assert.equal(storePriceTrusted(10999, 3000, 0.5), true); // from US$3 the old band: 3.7x
  assert.equal(storePriceTrusted(13000, 3000, 0.5), false);
  assert.equal(storePriceTrusted(1000, 3000, 0.5), false);
  assert.equal(storePriceTrusted(99999, null, 0.5), true);
});

test("an upcoming product is judged against the stores' median when TCGplayer's pre-order market is above it", () => {
  // Riftbound Legacy Vault Bundle, 2026-11-20 data: TCGplayer market US$94.65; Rift Compare's in-stock shops in USD.
  const shops = [4999, 4587, 4396, 4396, 3145, 4190, 4543, 4543, 4333, 4657];
  const ref = launchReferenceCents(9465, shops);
  assert.equal(ref, 4469.5);
  // Against the market every shop but one fell under the 50% floor; against the median all ten stand.
  assert.equal(shops.filter((u) => storePriceTrusted(u, 9465, 0.5)).length, 1);
  assert.equal(shops.filter((u) => storePriceTrusted(u, ref, 0.5)).length, 10);
  // A box priced like a pack is still another product.
  assert.equal(storePriceTrusted(1500, ref, 0.5), false);
});

test("the launch reference never rises above TCGplayer's market and needs three stores", () => {
  assert.equal(launchReferenceCents(5000, [9000, 9500, 9900]), 5000);
  assert.equal(launchReferenceCents(9465, [3000, 3100]), 9465); // two cheap shops cannot move it
  assert.equal(launchReferenceCents(null, [3000, 3100, 3200]), null);
  assert.equal(launchReferenceCents(9465, [3000, 3100, 3200, 3300]), 3150);
});

test("a launch reference 3+ stores set stands when one store leaves, for a week, and never rises above the market", () => {
  // Weiss Schwarz Persona 30th box, 2 Dec 2026: three US pre-orders US$43.99, 44.95, 63.00 against a US$199.69 market.
  const market = 19969;
  const set = launchReferenceCents(market, [4399, 4495, 6300]);
  assert.equal(set, 4495);
  // 3 Dec: one store left. Without the held reference the other two fall under half the market…
  assert.equal(heldLaunchReference(market, [4399, 4495], null), market);
  assert.equal(storePriceTrusted(4399, market, 0.5), false);
  // …with it they stand, at the same band they passed the day before.
  const ref = heldLaunchReference(market, [4399, 4495], set);
  assert.equal(ref, 4495);
  assert.equal(storePriceTrusted(4399, ref, 0.5), true);
  // A box priced like a pack is still another product.
  assert.equal(storePriceTrusted(1500, ref, 0.5), false);
  // No store left: nothing to judge, the market stands. A held reference never rises above the market.
  assert.equal(heldLaunchReference(market, [], set), market);
  assert.equal(heldLaunchReference(3000, [2900], set), 3000);
  // Three stores today decide on their own, held or not.
  assert.equal(heldLaunchReference(market, [9000, 9100, 9200], set), 9100);
  assert.equal(heldLaunchReference(null, [4399], set), null);
});

test("heldCentsFor: only within the week, and only while one of the stores that set it still lists the product", () => {
  const now = new Date("2026-12-03T13:00:00Z");
  const r = { cents: 4495, at: "2026-12-02T18:15:05.556Z", stores: ["cardboardfiat", "tcgguy", "tefuda"] };
  assert.equal(heldCentsFor(r, ["cardboardfiat", "tcgguy"], now), 4495);
  // A newcomer alone is never judged against it (it could be the very listing the market floor should catch).
  assert.equal(heldCentsFor(r, ["newshop"], now), null);
  assert.equal(heldCentsFor(r, [], now), null);
  assert.equal(heldCentsFor(r, ["tcgguy"], new Date(Date.parse(r.at) + (LAUNCH_REF_HOLD_H + 1) * 3_600_000)), null);
  assert.equal(heldCentsFor(undefined, ["tcgguy"], now), null);
});

test("nextLaunchRefs: today's 3+-store reference replaces yesterday's; 3+ stores at the market drop it; old ones expire", () => {
  const now = new Date("2026-12-03T13:00:00Z");
  const hoursAgo = (h: number) => new Date(now.getTime() - h * 3_600_000).toISOString();
  const st = ["a", "b", "c"];
  const prev = new Map([
    [1, { cents: 4495, at: hoursAgo(24), stores: st }],
    [2, { cents: 5000, at: hoursAgo(LAUNCH_REF_HOLD_H + 1), stores: st }],
    [3, { cents: 6000, at: hoursAgo(1), stores: st }],
    [4, { cents: 7000, at: hoursAgo(2), stores: st }],
    [5, { cents: 4495, at: hoursAgo(2), stores: st }],
  ]);
  const judged = new Map<number, { cents: number; stores: string[] } | null>([[3, { cents: 5900.5, stores: ["c", "a", "d"] }], [5, null]]);
  const out = nextLaunchRefs(prev, judged, now, (id) => id !== 4);
  assert.deepEqual(out.get(1), { cents: 4495, at: hoursAgo(24), stores: st }); // kept, its own time
  assert.equal(out.has(2), false); // expired
  assert.deepEqual(out.get(3), { cents: 5901, at: now.toISOString(), stores: ["a", "c", "d"] }); // set again today
  assert.equal(out.has(4), false); // no longer upcoming
  assert.equal(out.has(5), false); // 3+ stores today put the median at the market: the old lower reference goes
});

test("underPeers: a box far under every other store in its market is dropped (OP-18 at US$94.99, 2026-12-17)", async () => {
  const { underPeers } = await import("@/lib/import/sanity");
  const o = (source: string, cents: number, market = "US") => ({ source, market, cents, inStock: true });
  const list = [o("smoke", 9499), o("ce", 11499), o("wulf", 16499), o("a", 17499), o("b", 18499), o("c", 19999), o("d", 18999), o("eu1", 9999, "EU"), o("eu2", 16990, "EU"), o("eu3", 17000, "EU")];
  assert.deepEqual([...underPeers(list, "The Dominance of God Booster Box")].map((x) => x.source).sort(), ["ce", "smoke"]);
  // Three in a market is too few to judge.
  assert.equal(underPeers(list.filter((x) => x.market === "EU"), "The Dominance of God Booster Box").size, 0);
  // A pack: half the median.
  assert.equal(underPeers([o("p", 600), o("q", 1000), o("r", 1000), o("t", 1000)], "The Dominance of God Booster Pack").size, 0);
  assert.equal(underPeers([o("p", 400), o("q", 1000), o("r", 1000), o("t", 1000)], "The Dominance of God Booster Pack").size, 1);
  // Near TCGplayer's market it stays (old stock at shelf price, the other shops marked up): US$49.95 against a US$41 market.
  const usd = { marketUsdCents: 4104, usd: (x: { cents: number }) => x.cents };
  assert.equal(underPeers([o("old", 4995), o("q", 9999), o("r", 9999), o("t", 9999)], "Valiant Smashers Booster Box", usd).size, 0);
  assert.deepEqual([...underPeers(list, "The Dominance of God Booster Box", { marketUsdCents: 17994, usd: (x) => x.cents })].map((x) => x.source).sort(), ["ce", "smoke"]);
});

test("overPeers: with no TCGplayer market, a row over four times the other shops is another product (2026-12-24)", async () => {
  const { overPeers } = await import("@/lib/import/sanity");
  const usd = (x: { cents: number }) => x.cents;
  const o = (source: string, cents: number, market = "US", inStock = true) => ({ source, market, cents, inStock });
  // The 30th Celebration 2-Pack Blister: the only US shop asks US$180, the others are abroad.
  const blister = [o("itstimecards", 18000), o("a", 2530, "UK"), o("b", 2771, "AU"), o("c", 2999, "EU")];
  assert.deepEqual([...overPeers(blister, null, usd)].map((x) => x.source), ["itstimecards"]);
  // TCGplayer has a market: storePriceTrusted judges, not this.
  assert.equal(overPeers(blister, 2700, usd).size, 0);
  // Dear, not another product: Into the Inkdark's collector pack at US$117.46 beside a median of US$40.83.
  assert.equal(overPeers([o("universe", 11746, "EU"), o("a", 3500), o("b", 4083), o("c", 5189)], null, usd).size, 0);
  // Two others are too few to judge by, one shop's two rows are one shop, and a sold-out price is nobody's.
  assert.equal(overPeers([o("x", 18000), o("a", 2530), o("b", 2771)], null, usd).size, 0);
  assert.equal(overPeers([o("x", 18000), o("a", 2530), o("a", 2600, "UK"), o("b", 2771)], null, usd).size, 0);
  assert.equal(overPeers([o("x", 18000), o("a", 2530), o("b", 2771), o("c", 2999, "UK", false)], null, usd).size, 0);
  // One shop under two keys is one of the others, not two.
  assert.equal(overPeers([o("x", 18000), o("hobby", 2530), o("hobbyus", 2600), o("b", 2771)], null, usd, (k) => k.replace(/us$/, "")).size, 0);
  // A sold-out row is judged (CA$999.99 on a sold-out pre-order) but is never one of the others.
  assert.deepEqual([...overPeers([o("leo", 69535, "CA", false), o("a", 600), o("b", 695), o("c", 700)], null, usd)].map((x) => x.source), ["leo"]);
  // Two dear shops do not hide each other.
  assert.equal(overPeers([o("x", 69535), o("y", 30000), o("a", 600), o("b", 637), o("c", 650), o("d", 700)], null, usd).size, 2);
});

// The numbers are the site's own of 22 Dec 2026: the shops' in-stock prices in the US and TCGplayer's market, in cents.
const from = (cheapest: number, median: number) => [cheapest, median - 1, median, median + 1, median + 500];

test("an eBay price far over what the shops ask is not eBay's price for the product", () => {
  const over = (cents: number, shops: number[], market: number) => cents > ebayBand(shops, market).max;
  assert.equal(over(15900, from(4999, 5000), 5416), true); // Archazia's Island trove "& Epcot Stitch Promo"
  assert.equal(over(64999, from(20499, 26499), 21795), true); // The World's Strongest Warriors booster box
  assert.equal(over(3488, from(999, 1300), 1272), true); // a Tales of Middle-earth Set Booster pack
  assert.equal(over(9999, from(4499, 5499), 5871), false); // Azurite Sea trove: dear, and still a price somebody pays
  // Packs: the shops' prices are without postage, eBay's with it.
  assert.equal(over(1020, from(449, 499), 449), false); // Cyber Eden pack, postage included
  assert.equal(over(1058, from(299, 449), 205), false); // Beyond the Brave pack: 3.58 and 7.00 postage
  assert.equal(over(1500, from(499, 600), 701), false); // Archazia's Island pack
  // Yu Yu Hakusho box beside three shops: it may be the only listing there is.
  assert.equal(over(14500, [6000, 6700, 7999], 8059), false);
});

test("an eBay price a quarter under every shop, where five or more have it in stock, is not a sealed one", () => {
  const under = (cents: number, shops: number[], market: number | null) => cents < ebayBand(shops, market).min;
  assert.equal(under(22000, from(34500, 37499), 34371), true); // Phantasmal Flames booster box
  assert.equal(under(19999, from(30675, 32000), 29794), true); // Stellar Crown booster box
  assert.equal(under(13000, from(18499, 21995), 20451), true); // Journey Together booster box
  assert.equal(under(1299, from(1795, 2899), 1962), true); // Marvel Beginner Box: its loose cards
  assert.equal(under(5598, from(6999, 7999), 7100), false); // Ascended Heroes bundle: a real discount
  assert.equal(under(12000, from(14999, 16999), 15000), false); // Black Bolt Elite Trainer Box
  assert.equal(under(5298, from(6999, 7499), 5826), false); // History Pack 1 box: TCGplayer's own market is under every shop
  assert.equal(under(5598, from(6999, 7999), null), false);
  assert.equal(under(22000, from(34500, 37499).slice(1), 34371), false, "four shops are too few to judge by");
});

test("the band reads each shop once, in the market's own currency, and never a paid row", () => {
  const row = (source: string, cents: number, market = "US", inStock = true) => ({ source, market, cents, inStock });
  const five = [8000, 9500, 10000, 11000, 12000];
  const rows = [row("s0", 9000), ...five.map((c, i) => row(`s${i}`, c)), row("sold", 2000, "US", false), row("ebay", 1000), row("tcgplayer", 1100), row("amazon", 1200), row("ca", 1300, "CA")];
  assert.deepEqual(ebayBandOf(rows, "US", 9000, 1), ebayBand(five, 9000));
  assert.deepEqual(ebayBand(five, 9000), { min: 6000, max: 18300 });
  assert.deepEqual(ebayBandOf(five.map((c, i) => row(`s${i}`, c, "CA")), "CA", 9000, 1.4), { min: 6000, max: 18900 + 1120 });
  assert.deepEqual(ebayBandOf(rows, "CA", 9000, 1.4), { min: 0, max: Infinity });
  assert.deepEqual(ebayBandOf(undefined, "US", 9000, 1), { min: 0, max: Infinity });
});
