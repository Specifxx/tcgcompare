import { test } from "node:test";
import assert from "node:assert/strict";
import { buyTiming, dailyValues } from "@/lib/buy-timing";

const money = (c: number) => `$${(c / 100).toFixed(2)}`;
const T = 20000;

test("daily values carry a change-only series forward and treat 0 as out of stock", () => {
  assert.deepEqual(dailyValues([[T - 40, 5000], [T - 2, 0], [T - 1, 4500]], T, 4), [5000, null, 4500, 4500]);
});

test("answers against the 30-day median and low, from US store prices only, never a forecast", () => {
  const series: [number, number][] = [[T - 29, 10000], [T - 10, 9000]];
  const qa = buyTiming({ heading: "X Booster Box", series, today: T, now: { cents: 8500, store: "Shop A" }, money })!;
  assert.equal(qa.q, "Is now a good time to buy X Booster Box?");
  assert.match(qa.a, /\$85\.00 at Shop A, is 15% below the median of the last 30 days \(\$100\.00\), and the lowest it has been/);
  assert.match(qa.a, /does not predict/);
  assert.doesNotMatch(qa.a, /will|expect|TCGplayer/i);
  const above = buyTiming({ heading: "X", series, today: T, now: { cents: 9100, store: "B" }, money })!;
  assert.match(above.a, /9% below the median.*; the lowest in that time was \$90\.00/);
});

test("no question without a US store price or with under 7 priced days", () => {
  assert.equal(buyTiming({ heading: "X", series: [[T - 29, 100]], today: T, now: null, money }), null);
  assert.equal(buyTiming({ heading: "X", series: [[T - 5, 100]], today: T, now: { cents: 100, store: "A" }, money }), null);
  assert.equal(buyTiming({ heading: "X", series: [[T - 29, 0]], today: T, now: { cents: 100, store: "A" }, money }), null);
});
