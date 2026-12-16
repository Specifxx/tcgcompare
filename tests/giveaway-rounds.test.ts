import { test } from "node:test";
import assert from "node:assert/strict";
import { GIVEAWAY, closesShort, currentGiveaway, nextGiveaway, roundState, winnerTimeline } from "../src/lib/giveaway";

// No next round on this site (owner, 2026-12-03): the December round still draws, claims and shows its winner.
test("no next round, and the closed round stays current for the winners spotlight", () => {
  const after = new Date("2026-12-20T00:00:00Z");
  assert.equal(nextGiveaway(new Date("2026-12-10T00:00:00Z")), null);
  assert.equal(currentGiveaway(after).key, GIVEAWAY.key);
  assert.equal(roundState(GIVEAWAY, after), "closed");
  assert.equal(closesShort(GIVEAWAY), "14 Dec");
  const t = winnerTimeline(GIVEAWAY);
  assert.ok(t.length >= 4);
  assert.match(t[t.length - 1].what, /prize expires/);
  assert.doesNotMatch(t.map((x) => x.what).join(" "), /redraw/i);
});
