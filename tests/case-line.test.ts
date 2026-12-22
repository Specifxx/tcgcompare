import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { caseLineOn, caseLineText } from "../src/components/CaseLine";

test("case line starts 2 Jan 2027 only", () => {
  assert.equal(caseLineOn(Date.parse("2027-01-01T23:59:00Z")), false);
  assert.equal(caseLineOn(Date.parse("2027-01-02T00:00:00Z")), true);
});

test("count and per box only from the case's own title", () => {
  const withCount = caseLineText({ box: { priceCents: 10000 }, kase: { id: 2, name: "Foo Booster Box Case (6 Boxes)", tcgUrl: "https://www.tcgplayer.com/product/2", priceCents: 54000 } });
  assert.equal(withCount!.label, "Case of 6");
  assert.ok(withCount!.price.includes("540.00"));
  assert.ok(withCount!.perBox?.includes("90.00"));
  const noCount = caseLineText({ box: { priceCents: 10000 }, kase: { id: 2, name: "Foo Booster Box Case", tcgUrl: "https://www.tcgplayer.com/product/2", priceCents: 54000 } });
  assert.equal(noCount!.perBox, null);
  assert.equal(noCount!.label.includes("Case of"), false);
});

test("no line without a price or a TCGplayer page", () => {
  assert.equal(caseLineText({ box: { priceCents: 1 }, kase: { id: 2, name: "X Case", tcgUrl: "https://x", priceCents: null } }), null);
  assert.equal(caseLineText({ box: { priceCents: 1 }, kase: { id: 2, name: "X Case", tcgUrl: "", priceCents: 500 } }), null);
});

test("the line is bx-only, an Ad, a tracked link and never 'cheapest'", () => {
  const src = readFileSync("src/components/CaseLine.tsx", "utf8");
  assert.match(src, /bx-only/);
  assert.match(src, /data-ad="case-line"/);
  assert.match(src, /goHref\(/);
  assert.match(src, />Ad</);
  assert.doesNotMatch(src.replace(/^\/\/.*$/gm, ""), /cheapest/i);
});

test("the Case available chip: box tiles only, bx-only, from 2 Jan, opens the case page", () => {
  const tile = readFileSync("src/components/ProductTile.tsx", "utf8");
  assert.match(tile, /sealedTier\(p\.sealedType \?\? ""\) === 1 && caseLineOn\(\)/);
  const face = readFileSync("src/components/TileFace.tsx", "utf8");
  assert.match(face, /className="bx-only pc-chip"/);
  assert.match(face, /data-case-chip=\{`\/card\/\$\{kase\}`\}/);
  const tracker = readFileSync("src/components/BxTracker.tsx", "utf8");
  assert.match(tracker, /window\.addEventListener\("click", onChip, true\)/);
  assert.match(tracker, /href\.startsWith\("\/"\)/);
});
