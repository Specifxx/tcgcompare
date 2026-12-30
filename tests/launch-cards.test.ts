import test from "node:test";
import assert from "node:assert/strict";
import { launchRows, plainText, toGallery, type Launch, type TcgProduct } from "../src/lib/launch-cards";

const L: Launch = {
  slug: "x",
  groups: [{ category: 3, group: 1 }, { category: 85, group: 2, tag: "Japanese print" }],
  fields: { colour: "CardType", type: ["Stage", "CardType"], kind: "rarity", stats: [["HP", "{} HP"]], text: ["Attack 1"] },
  top: ["Special Art Rare"],
  until: "2099-01-01",
};
const p = (productId: number, groupId: number, name: string, f: Record<string, string>, imageCount = 1): TcgProduct => ({
  productId, groupId, name, imageCount, extendedData: Object.entries(f).map(([k, value]) => ({ name: k, value })),
});

test("a launch gallery holds cards only, the rarest first, and an English card replaces its Japanese print", () => {
  const list = [
    p(1, 2, "Booster Box", { Description: "30 packs" }),
    p(2, 2, "Riolu - 044/078", { Number: "044/078", Rarity: "Common", CardType: "Fighting", Stage: "Basic", HP: "70" }),
    p(3, 2, "Sigilyph ex - 110/078", { Number: "110/078", Rarity: "Special Art Rare", CardType: "Psychic" }),
    p(4, 2, "Hiker", { Number: "070/078", Rarity: "Uncommon", CardType: "Trainer - Supporter" }),
  ];
  const day1 = launchRows(L, list, [], "2027-01-01");
  assert.deepEqual(day1.map((r) => r.name), ["Sigilyph ex", "Riolu", "Hiker"]);
  assert.deepEqual(day1[2].colours, ["Trainer"]);
  assert.equal(day1[1].stats, "70 HP");
  const day2 = launchRows(L, [...list, p(5, 1, "Riolu - 045/080", { Number: "045/080", Rarity: "Common", CardType: "Fighting" }, 0)], day1, "2027-01-02");
  assert.deepEqual(day2.map((r) => [r.id, r.since]), [[5, "2027-01-02"], [3, "2027-01-01"], [4, "2027-01-01"]]);
  // Listed but not photographed yet: in the file, not in the gallery.
  assert.deepEqual(toGallery(day2).map((c) => c.id), ["3", "4"]);
  assert.equal(toGallery(day2)[0].note, "Japanese print");
});

test("rules text loses its HTML and keeps its lines", () => {
  assert.equal(plainText("<strong>Ability: X</strong> Once&nbsp;a turn.<br> Then &amp; there"), "Ability: X Once a turn.\nThen & there");
});
