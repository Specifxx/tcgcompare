import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { hotChart, latestDay, moveLabel, hotName } from "../src/lib/hot100";

// The weekly Hot 100 (owner, 2026-11-18): real risers only, last week's place from the same history.
const D = 20_400;
const s = (...pts: [number, number][]) => pts;

test("ranks only real seven-day risers, biggest first, and keeps the honest count", () => {
  const inputs = [
    { item: "flat", series: s([D - 30, 1000]) },
    { item: "up10", series: s([D - 30, 1000], [D - 1, 1100]) },
    { item: "up50", series: s([D - 30, 1000], [D, 1500]) },
    { item: "down", series: s([D - 30, 1000], [D, 900]) },
    { item: "cheap", series: s([D - 30, 100], [D, 200]) },
    { item: "young", series: s([D - 3, 1000], [D, 2000]) },
  ];
  const c = hotChart(inputs, D);
  assert.deepEqual(c.rows.map((r) => r.item), ["up50", "up10"]);
  assert.equal(c.rows[0].change, 50);
  assert.equal(c.rows[0].cents, 1500);
  assert.equal(hotName(c.rows.length), "Hot 2");
});

test("last week's place is worked out the same way seven days earlier", () => {
  const inputs = [
    { item: "a", series: s([D - 20, 1000], [D - 8, 1300], [D, 1400]) }, // last week +30%, this week +7.7%
    { item: "b", series: s([D - 20, 1000], [D - 9, 1100], [D, 2000]) }, // last week +10%, this week +81.8%
    { item: "c", series: s([D - 20, 1000], [D - 1, 1050]) }, // new this week
  ];
  const c = hotChart(inputs, D);
  assert.deepEqual(c.rows.map((r) => [r.item, r.lastRank]), [["b", 2], ["a", 1], ["c", null]]);
  assert.equal(moveLabel(c.rows[0], c.lastWeekSize), "▲ 1");
  assert.equal(moveLabel(c.rows[1], c.lastWeekSize), "▼ 1");
  assert.equal(moveLabel(c.rows[2], c.lastWeekSize), "NEW");
  assert.equal(moveLabel({ rank: 1, lastRank: null }, 0), null);
  assert.equal(latestDay(inputs), D);
});

test("caps at 100", () => {
  const inputs = Array.from({ length: 150 }, (_, i) => ({ item: i, series: s([D - 10, 1000], [D, 1001 + i]) }));
  assert.equal(hotChart(inputs, D).rows.length, 100);
  assert.equal(hotChart(inputs, D).rows[0].item, 149);
});

test("the page and its share image exist and read the same chart", () => {
  for (const f of ["src/app/hot-100/page.tsx", "src/app/hot-100/opengraph-image.tsx"]) {
    const src = fs.readFileSync(f, "utf8");
    assert.match(src, /hotChart\(/);
    assert.doesNotMatch(src, /fetch\(/);
  }
});

test("the biggest drops: the same week and floor, the other way, biggest fall first (owner, 2026-11-20)", async () => {
  const { hotDrops } = await import("../src/lib/hot100");
  const inputs = [
    { item: "up", series: s([D - 30, 1000], [D, 1500]) },
    { item: "down10", series: s([D - 30, 1000], [D - 1, 900]) },
    { item: "down40", series: s([D - 30, 1000], [D, 600]) },
    { item: "cheap", series: s([D - 30, 400], [D, 200]) },
    { item: "flat", series: s([D - 30, 1000]) },
  ];
  assert.deepEqual(hotDrops(inputs, D).map((r) => [r.item, r.rank, r.change]), [["down40", 1, -40], ["down10", 2, -10]]);
  assert.equal(hotDrops(inputs, D, { max: 1 }).length, 1);
});

// A visitor from a shared link comes for the list (2026-12-22): photo, whole name, the price that moved and a Buy button in every row,
// the first product on a phone's first screen, and how it is worked out under it.
test("the chart opens the page, and no name is cut", () => {
  const src = fs.readFileSync("src/app/hot-100/page.tsx", "utf8");
  assert.doesNotMatch(src, /truncate|line-clamp/);
  assert.match(src, /imageAt\(p\.image, "200w"\)/);
  assert.match(src, /<HotBuy item=\{buyItem\(p\)\} \/>/);
  const page = src.slice(src.indexOf("export default"));
  const chart = page.indexOf("rows.slice(0, HOT_FIRST)");
  assert.ok(chart > 0 && chart < page.indexOf("<KeepUpStrip"), "the email box stands after the tenth row");
  assert.ok(chart < page.indexOf("<ShareButton") && chart < page.indexOf("How it works"));
  // The top three again, as a block of their own, only where there is room for both.
  assert.match(page, /<div className="hidden sm:block">\s*<SealedQuickBuy/);
});

// The picture a link to the chart shows (2026-12-22): three rises and three drops with TCGplayer's own photos, in the site's typefaces.
test("the link picture draws real product photos, and a photo that fails leaves a plain tile", async () => {
  const { changeText, clipName, photoData } = await import("../src/lib/og/list-card");
  assert.equal(clipName("Pokemon GO Booster Pack", 52), "Pokemon GO Booster Pack");
  assert.equal(clipName("Secret Lair Drop: Secret Lair x Dune: Deserts of Arrakis - Non-Foil Edition", 52), "Secret Lair x Dune: Deserts of Arrakis - Non-Foil…");
  assert.equal(clipName("Secret Lair Drop: Showcase: Read The Fine Print - Traditional Foil Edition", 52), "Secret Lair Drop: Showcase: Read The Fine Print…");
  assert.equal(changeText(128.04), "+128%");
  assert.equal(changeText(9.96), "+10%");
  assert.equal(changeText(4.6), "+4.6%");
  assert.equal(changeText(-62), "−62%");
  assert.equal(await photoData(null), null);
  assert.equal(await photoData("/images/none.webp"), null);
  // Files satori can read, written out so that the build ships them with the route.
  const src = fs.readFileSync("src/lib/og/list-card.tsx", "utf8");
  for (const f of ["Archivo-600.woff", "Archivo-800.woff", "IBMPlexMono-600.woff"]) {
    assert.ok(src.includes(`"src/lib/og/fonts/${f}"`), f);
    assert.equal(fs.readFileSync(`src/lib/og/fonts/${f}`).subarray(0, 4).toString("latin1"), "wOFF", f);
  }
  // next/og joins its own year-long header onto a "Cache-Control" written with capitals.
  assert.match(src, /"cache-control": "public, max-age=3600, s-maxage=86400"/);
});
