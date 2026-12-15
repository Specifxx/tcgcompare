import test from "node:test";
import assert from "node:assert/strict";
import { relatedPicks } from "../src/lib/related-picks";

const rows = Array.from({ length: 12 }, (_, id) => ({ id }));
test("keep leaders and link both ways around a mid-price item, skipping unavailable neighbours", () => {
  const picks = relatedPicks(rows, 8, id => id !== 7 && id !== 0);
  assert.deepEqual(picks.map(x => x.id), [1, 2, 9, 6, 3, 4]);
});
test("sparse inventory fills remaining slots without repeats or self-links", () => {
  assert.deepEqual(relatedPicks(rows.slice(0, 4), 0, id => id === 3), [rows[3], rows[1], rows[2]]);
  assert.deepEqual(relatedPicks(rows.slice(0, 1), 0, () => true), []);
  assert.deepEqual(relatedPicks(rows, 99, () => false), rows.slice(0, 6));
});
