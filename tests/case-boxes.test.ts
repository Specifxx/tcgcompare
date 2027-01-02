import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { boxesInCase, perBoxCents } from "@/lib/case-boxes";
import { caseRows } from "@/lib/game-study";
import { LINES } from "@/lib/lines";
import { caseLineText } from "@/components/CaseLine";

const gun = LINES.find((l) => l.id === "gun")!;

test("a case's boxes come from its title, else from the game, else nothing", () => {
  const c = (name: string, sealedType = "Case") => ({ name, sealedType });
  assert.equal(boxesInCase(c("Stardust Trails Booster Box Case"), gun), 12);
  assert.equal(boxesInCase(c("Foo Booster Box Case (6 Boxes)"), gun), 6);
  assert.equal(boxesInCase(c("Freedom Ascension Deck Build Box Case"), gun), null); // another product
  assert.equal(boxesInCase(c("Stardust Trails Booster Box", "Booster Box"), gun), null);
  assert.equal(boxesInCase(c("Foo Booster Box Case"), { }), null); // a game with no sourced count
  assert.equal(perBoxCents(89944, 12), 7496); // never rounded down
});

test("the Gundam case rows are US dollar prices, one per set, newest first", () => {
  const rows = caseRows("gun");
  assert.ok(rows.length >= 5);
  for (const r of rows) assert.ok(r.boxes === 12 && r.perBox * 12 >= r.caseCents && /case$/i.test(r.kase.name));
  assert.deepEqual(rows.map((r) => r.rel), rows.map((r) => r.rel).sort().reverse());
  assert.equal(new Set(rows.map((r) => r.set)).size, rows.length);
  assert.deepEqual(caseRows("mtg"), []); // no sourced count, no claim
});

test("the case line states the game's count when the title has none", () => {
  const t = caseLineText({ box: { priceCents: 6999 }, kase: { id: 1, name: "Stardust Trails Booster Box Case", tcgUrl: "https://www.tcgplayer.com/product/710653", priceCents: 89944, boxes: 12 } });
  assert.equal(t!.label, "Case of 12");
  assert.ok(t!.perBox!.includes("74.96"));
});

test("the game page sells cases and the set page's block says what a box costs", () => {
  assert.match(readFileSync("src/app/games/[slug]/page.tsx", "utf8"), /<SealedQuickBuy[^>]*from="game_cases"/);
  assert.match(readFileSync("src/app/sets/[slug]/page.tsx", "utf8"), /boxes: boxesInCase\(p, line\)/);
  assert.match(readFileSync("src/components/SealedQuickBuy.tsx", "utf8"), /data-per-box/);
});

test("the buy block leads with TCGplayer (owner, 2027-01-02) and still names a shop's lower price", () => {
  const s = readFileSync("src/components/SealedQuickBuy.tsx", "utf8");
  assert.match(s, /const paid = paidFirst \|\| !!tcg;/);
  assert.match(s, /local\.currency !== tcg\.currency \|\| local\.cents < tcg\.cents/);
});
