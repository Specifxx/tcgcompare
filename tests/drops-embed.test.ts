import { test } from "node:test";
import assert from "node:assert/strict";
import { dropHref, dropsFor, dropsWidgetHtml, roomOfLine } from "../src/lib/drops-embed";
import type { LoggedDrop } from "../src/lib/sniper-board";

const d = (p: number): LoggedDrop => ({ id: String(p), at: "2026-12-02T00:00:00Z", kind: "restock", p, s: "x", c: 1000 });

test("a game's widget shows only that game's drops, newest first, at most five", () => {
  const line: Record<number, string> = { 1: "pkm", 2: "mtg", 3: "pkj", 4: "gun", 5: "pkm", 6: "pkm", 7: "pkm", 8: "pkm" };
  const all = [1, 2, 3, 4, 5, 6, 7, 8].map(d);
  assert.deepEqual(dropsFor("pokemon", all, (p) => line[p]).map((x) => x.p), [1, 3, 5, 6, 7]);
  assert.deepEqual(dropsFor("magic", all, (p) => line[p]).map((x) => x.p), [2]);
  assert.deepEqual(dropsFor("other", all, (p) => line[p]).map((x) => x.p), [4]);
  assert.equal(dropsFor("all", all, (p) => line[p]).length, 5);
  assert.equal(roomOfLine(null), "other");
});

test("the widget links each drop to our page with tracking, is noindex, and has one hub link", () => {
  const href = dropHref("https://tcgprices.app", "abc", "pokemon");
  assert.equal(href, "https://tcgprices.app/card/abc?utm_source=embed&utm_medium=embed&utm_campaign=sniper-pokemon");
  const html = dropsWidgetHtml({ site: "TCG Prices", siteUrl: "https://tcgprices.app", room: "pokemon", rows: [{ name: "Box <1>", store: "S", price: "$10.00", what: "Back in stock", href }] });
  assert.match(html, /noindex/);
  assert.match(html, /Box &lt;1&gt;/);
  assert.equal((html.match(/discord\.gg/g) ?? []).length, 1);
  assert.doesNotMatch(html, /window\.open|location\s*=/);
});
