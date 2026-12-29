// The publisher's own release day wins over TCGplayer's (lib/set-releases.ts, 2026-12-29).
import assert from "node:assert/strict";
import { test } from "node:test";
import { SET_RELEASES, releaseNote, setReleaseDay } from "../src/lib/set-releases";

test("a listed set goes by its publisher's day, every other set by TCGplayer's", () => {
  assert.equal(setReleaseDay(24890, "2027-02-05T00:00:00"), "2027-02-12");
  assert.equal(setReleaseDay(24982, "2027-06-30T00:00:00"), "2027-04-02");
  assert.equal(setReleaseDay(1, "2027-01-29T00:00:00"), "2027-01-29");
  assert.equal(setReleaseDay(1, null), null);
});

test("the answer names where the day comes from", () => {
  assert.equal(releaseNote(1), "the date TCGplayer lists for the set");
  for (const [id, r] of Object.entries(SET_RELEASES)) {
    assert.match(r.releasedOn, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(r.source.length > 10, `${id} needs a source`);
    assert.doesNotMatch(releaseNote(Number(id)), /TCGplayer/);
  }
});
