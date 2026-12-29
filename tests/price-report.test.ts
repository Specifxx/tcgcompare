// The price report (lib/price-report.ts): own store prices, dated, quotable, and careful about what it names.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { change, gameFigure, inBlackFridayWeek, median, MIN_STORES_NAMED, moved, nearMarket, priceReport, REPORT_CSV_HEADER, reportCsv, reportLead, weekPrice, type BoxFigure } from "@/lib/price-report";
import { LINES } from "@/lib/lines";
import { GET } from "@/app/llms.txt/route";

test("a box's price is the middle of its week, and needs four days in stock", () => {
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([]), null);
  assert.equal(weekPrice([[100, 5000], [106, 100]], 106), 5000, "one odd day does not move it");
  assert.equal(weekPrice([[100, 5000], [103, 0]], 106), null, "sold out four days of seven");
  assert.equal(weekPrice([[104, 5000]], 106), null, "three days old");
  assert.equal(weekPrice(undefined, 106), null);
});

test("a game's change is the middle of its boxes' own changes, so a new dear box does not move it", () => {
  const b = (now: number, was: number | null): BoxFigure => ({ p: {} as BoxFigure["p"], set: "", game: "", gameSlug: "", released: "", sound: true, now, was, pct: was == null ? null : change(now, was), stores: 5 });
  const g = gameFigure(LINES[0], [b(100, 100), b(110, 100), b(100, 100), b(100, 100), b(90000, null)])!;
  assert.equal(g.pct, 0);
  assert.equal(g.compared, 4);
  assert.equal(gameFigure(LINES[0], [b(1, 1)]), null, "too few boxes to speak for a game");
  assert.equal(gameFigure(LINES[0], [b(100, 100), b(100, null), b(100, null), b(100, null)])!.pct, null);
});

test("a named rise or fall has enough stores and sits near the market on both days", () => {
  assert.equal(nearMarket(5788, 9515), false, "a wrong listing, not a price: Radiance, Nov 2026");
  assert.equal(nearMarket(9300, 9515), true);
  assert.equal(nearMarket(9300, null), false);
  const r = priceReport()!;
  assert.ok(r.games.length >= 10 && r.boxes.length >= 100, `${r.games.length} games, ${r.boxes.length} boxes`);
  for (const x of [...r.risers, ...r.fallers]) assert.ok(x.sound && x.stores >= MIN_STORES_NAMED, x.p.name);
});

test("the first sentence carries price, country, day and our name inside 200 characters", () => {
  const r = priceReport()!;
  const s = reportLead(r, "29 Dec 2026", "TCG Prices", (c) => `US$${(c / 100).toFixed(2)}`);
  assert.ok(s.length <= 200, `${s.length}: ${s}`);
  assert.match(s.slice(0, 200), /29 Dec 2026.*US stores.*US\$\d/);
  assert.match(s, /TCG Prices/);
  assert.equal(moved(0.01), "unchanged");
  assert.equal(moved(-3.72), "down 3.7%");
  assert.equal(inBlackFridayWeek("2026-11-29"), true);
  assert.equal(inBlackFridayWeek("2026-12-10"), false);
});

test("the CSV gives away store prices alone", () => {
  assert.ok(!REPORT_CSV_HEADER.some((h) => /market|ebay|amazon|reference/.test(h)));
  const lines = reportCsv(priceReport()!, "https://tcgprices.app").trim().split("\n");
  assert.equal(lines[0], REPORT_CSV_HEADER.join(","));
  assert.equal(lines.length, priceReport()!.boxes.length + 1);
});

test("llms.txt opens with the report and lists every game", async () => {
  const t = await GET().text();
  assert.match(t, /\/price-report\)/);
  assert.match(t, /\/games\/pokemon\)/);
  assert.match(t, /\/singles\)/);
});

test("the dated answer never sits in a header element: programs that turn a page into text often drop one whole", () => {
  const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : e.name === "page.tsx" ? [`${d}/${e.name}`] : []));
  for (const f of walk("src/app")) {
    const s = fs.readFileSync(f, "utf8");
    for (const m of s.matchAll(/<header[\s\S]*?<\/header>/g)) assert.doesNotMatch(m[0], /<AnswerLine|data-answer/, f);
  }
});
