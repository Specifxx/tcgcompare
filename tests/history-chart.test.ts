import { test } from "node:test";
import assert from "node:assert/strict";
import { dailyValues, freeLows, historyLines, rangeView, recordedByMarket } from "../src/lib/history-chart";

test("dailyValues carries each value until the next point, and 0 is a gap for store lows", () => {
  assert.deepEqual(dailyValues([[10, 500], [12, 0], [13, 450]], 9, 14, true), [null, 500, 500, null, 450, 450]);
  assert.deepEqual(dailyValues([[10, 500], [12, 0]], 10, 12), [500, 500, 0]);
});

test("historyLines converts TCGplayer's US cents at the market's rate and keeps the store line in its own cents", () => {
  const l = historyLines([[100, 1000]], [[101, 1600]], 1.5, 103)!;
  assert.deepEqual(l.days, [100, 101, 102, 103]);
  assert.deepEqual(l.market, [1500, 1500, 1500, 1500]);
  assert.deepEqual(l.local, [null, 1600, 1600, 1600]);
});

test("historyLines draws the local line alone when there is no TCGplayer price, and nothing with under two days", () => {
  const l = historyLines(undefined, [[100, 900], [102, 800]], 1, 102)!;
  assert.deepEqual(l.local, [900, 900, 800]);
  assert.ok(l.market.every((v) => v == null));
  assert.equal(historyLines(undefined, undefined, 1, 102), null);
  assert.equal(historyLines([[102, 900]], undefined, 1, 102), null);
});

test("historyLines starts no earlier than `days` before the last day", () => {
  const l = historyLines([[0, 100]], undefined, 1, 500, 365)!;
  assert.equal(l.days[0], 135);
});

test("a range is its last N days with their own y bounds, and nothing where no line has a value in it", () => {
  const days = Array.from({ length: 8 }, (_, i) => 100 + i);
  assert.equal(rangeView(days, [[1, 2, 3, 4, 5, 6, 7, 8]], 7)!.start, 0);
  assert.equal(rangeView(days, [[1, 2, 3, 4, 5, 6, 7, 8]], 1)!.start, 6);
  assert.equal(rangeView(days, [[1, 2, 3, 4, 5, 6, 7, 8]], Infinity)!.start, 0);
  assert.equal(rangeView(days, [[500, 500, 500, 500, 500, 500, null, null]], 1), null);
});

test("a page carries 7 days of store prices per market, and how many days exist", () => {
  const lows = { US: [[60, 900], [90, 800], [99, 700]] as [number, number][], CA: [[90, 0]] as [number, number][] };
  assert.deepEqual(freeLows(lows, 100).US, [[93, 800], [99, 700]]);
  assert.deepEqual(recordedByMarket(lows, 100), { US: 41 }, "a market no store ever had it in offers no history");
});
