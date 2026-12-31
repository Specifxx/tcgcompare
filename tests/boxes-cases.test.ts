import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Boxes and cases everywhere (owner, 2026-12-18; DECISIONS.md): the shared ranking file, the 80/20 holdout and their wiring here.
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("the ranking rule: the popular set first, then case, box, bundle; a case without a live paid row is skipped", async () => {
  const { orderSealed, caseCount } = await import("../src/lib/sealed-rank");
  const items = [
    { n: "Pack", set: "a", type: "Booster Pack", pop: 90, live: true },
    { n: "Box", set: "a", type: "Booster Box", pop: 10, live: true },
    { n: "Dead case", set: "a", type: "Booster Box Case", pop: 50, live: false },
    { n: "Other box", set: "b", type: "Booster Box", pop: 5, live: true },
  ];
  assert.deepEqual(orderSealed(items, (x) => x, { limit: 4, min: 4 }).map((x) => x.n), ["Box", "Other box", "Pack"]);
  assert.equal(caseCount("Yu-Gi-Oh! Phantom Revenge Booster Box Case (12 Boxes)"), 12);
  assert.equal(caseCount("Phantom Revenge 12-Box Case"), 12);
  for (const n of ["Extra Booster: One Piece Heroines Edition Vol.2 - Booster Box Case", "TEKKEN 8 Booster Box Case", "Story Booster 02 Booster Box Case", "Kaiju No. 8 - Booster Box Case"]) assert.equal(caseCount(n), null, n);
  assert.equal(caseCount("Flesh and Blood Omens of the Third Age Booster Box Case"), null);
});

test("wiring: holdout in <head>, bx-only CSS, buy_tier beside buy_click, rails box-first, search lead for the on arm only", () => {
  assert.match(read("src/app/layout.tsx"), /BX_BOOT_SCRIPT/);
  assert.match(read("src/app/layout.tsx"), /<BxTracker \/>/);
  assert.match(read("src/app/globals.css"), /html:not\(\[data-bx="on"\]\) \.bx-only/);
  assert.match(read("src/components/BuyClickTracker.tsx"), /track\("buy_tier", \{ k: tier, placement \}\)/);
  assert.match(read("src/lib/card-ads.ts"), /railMemo \?\?= siteLineup\(/);
  assert.match(read("src/app/api/search/route.ts"), /\.\.\.\(lead\.length \? \{ lead \} : \{\}\)/);
  assert.match(read("src/components/SearchBox.tsx"), /bxArmNow\(\) === "on"/);
});

test("alert feed: a box points at its own case (RiftCompare's alert email adds the case line)", async () => {
  const { buildAlertFeed } = await import("../src/lib/alert-feed");
  const f = buildAlertFeed();
  const linked = Object.values(f.items).filter((it) => it.c);
  assert.ok(linked.length > 0);
  for (const it of linked) assert.equal(f.items[it.c!].n.toLowerCase(), `${it.n.toLowerCase()} case`);
});
