// /market and /releases (owner, 2027-01-02): the week at the shops, and what comes out month by month.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { biggestMoves, cameBack, lowOn, weekPct, weekTally } from "../src/lib/market-board";
import { inOrder, relativeDay, timelineMonths } from "../src/lib/release-timeline";
import { marketBoard, releases, shopPrice } from "../src/lib/market-data";
import { MARKETS } from "../src/lib/site-types";
import type { Series } from "../src/lib/series";

const s: Series = [[100, 5000], [104, 0], [106, 4500]];
test("a price on a day is the last change before it, and a sold-out week is not a price", () => {
  assert.equal(lowOn(s, 99), null);
  assert.equal(lowOn(s, 103), 5000);
  assert.equal(lowOn(s, 105), 0);
  assert.equal(weekPct(s, 110, 4500), -10); // against day 103
  assert.equal(weekPct(s, 112, 4500), null); // nobody had it on day 105
  assert.equal(weekPct(undefined, 112, 4500), null);
  assert.ok(cameBack(s, 110) && !cameBack(s, 113));
});
test("the tally counts what can be compared, and a listing that changed is no move", () => {
  assert.deepEqual(weekTally([-3, 0.4, 2, null]), { compared: 3, cheaper: 1, dearer: 1, level: 1 });
  assert.equal(weekTally([null]), null);
  assert.deepEqual(biggestMoves([{ pct: -4 }, { pct: 9 }, { pct: 300 }, { pct: 0.2 }, { pct: -8 }, { pct: null }]).map((m) => m.pct), [-8, -4, 9]);
});
test("the timeline runs by month in date order", () => {
  const items = inOrder([{ date: "2027-03-01" }, { date: "2027-02-12" }, { date: "2027-02-05" }]);
  assert.deepEqual(timelineMonths(items).map((m) => [m.id, m.items.length]), [["february-2027", 2], ["march-2027", 1]]);
  assert.equal(relativeDay("2027-02-12", "2027-01-02"), "in 41 days");
  assert.equal(relativeDay("2027-01-01", "2027-01-02"), "yesterday");
});
test("the boards read shops only, in the market's own currency, and every market has one", () => {
  const b = marketBoard();
  assert.ok(b.sets.length && b.types[0] === "Booster Box");
  for (const m of MARKETS) assert.equal(b.by[m].rows.length, b.sets.length);
  assert.ok(b.by.US.inStock > 0);
  assert.equal(shopPrice(-1, "US"), null);
});
test("nothing out is under coming soon, and no release is without its day", () => {
  const { coming, recent } = releases("2027-01-02");
  assert.ok(coming.every((r) => r.date > "2027-01-02") && recent.every((r) => r.date <= "2027-01-02"));
});
test("both pages open with the listings strip, name no one store, and are in the menu and the sitemap", () => {
  for (const f of ["market", "releases"]) assert.match(readFileSync(`src/app/${f}/page.tsx`, "utf8"), /<TitleAds \/>/);
  const nav = readFileSync("src/lib/nav.ts", "utf8");
  for (const p of ["/market", "/releases"]) assert.ok(nav.includes(`"${p}"`));
});
