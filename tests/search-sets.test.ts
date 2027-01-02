import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { products, setById } from "@/lib/data";
import { searchSets, setsOfNumber } from "@/lib/search-sets";

// This site lists sealed product, so a card's number used to find nothing (owner, 2027-01-02): now it finds the set the card is from.
const SETS = [
  { name: "Newtype Rising", abbr: "GD01" },
  { name: "Steel Requiem", abbr: "GD03" },
  { name: "Legend of Blue Eyes White Dragon", abbr: "LOB" },
  { name: "Spark of Rebellion", abbr: "SOR" },
  { name: "Welcome to Rathe", abbr: "WTR" },
  { name: "Whispers in the Well", abbr: "10" },
];
const from = (q: string) => setsOfNumber(SETS, q)?.sets.map((s) => s.abbr) ?? [];

test("a card's number names its set, however it is typed", () => {
  for (const q of ["GD01-001", "gd01 001", "GD1-001"]) assert.deepEqual(from(q), ["GD01"], q);
  for (const q of ["LOB-EN001", "LOB-001", "lob-e001"]) assert.deepEqual(from(q), ["LOB"], q);
  for (const q of ["SOR 012", "SOR_012", "sor012"]) assert.deepEqual(from(q), ["SOR"], q);
  assert.deepEqual(from("WTR001"), ["WTR"]);
  assert.deepEqual(from("12/204 10"), ["10"]);
  assert.deepEqual(from("12/204 • EN • 10"), ["10"]);
});

test("a name, a code alone, a number alone or a longer word is no card number", () => {
  for (const q of ["booster box", "GD01", "001", "12/204", "GD0100", "explorer 012", ""]) assert.deepEqual(from(q), [], q);
});

test("a code more than three sets share names none of them", () => {
  const same = ["A", "B", "C", "D"].map((name) => ({ name, abbr: "PRM" }));
  assert.equal(setsOfNumber(same, "PRM 001"), null);
  assert.equal(setsOfNumber(same.slice(0, 2), "PRM 001")?.sets.length, 2);
});

test("a set's own name finds a link to its page, with no price and no photo of its own", () => {
  const p = products().find((x) => x.kind === "sealed" && x.sealedType !== "Insert" && setById(x.setId))!;
  const s = setById(p.setId)!;
  const { sets } = searchSets(s.name, [], 8);
  const hit = sets.find((x) => x.href === `/sets/${s.slug}`);
  assert.ok(hit, s.name);
  assert.equal(hit.price, "");
  assert.match(hit.set, /^Set · \d+ products?/);
});

test("the search route and the box both use it", () => {
  assert.match(readFileSync("src/app/api/search/route.ts", "utf8"), /searchSets\(/);
  assert.match(readFileSync("src/components/SearchBox.tsx", "utf8"), /Set, product or card number|card number/);
});
