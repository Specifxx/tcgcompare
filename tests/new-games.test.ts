import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { judgeCategories, newGamesVerdict, type NewGamesState } from "@/lib/new-games";

const cats = (ids: number[]) => ids.map((categoryId) => ({ categoryId, name: `Game ${categoryId}` }));

test("new games: the first run is the baseline and reports nothing", () => {
  const { state, fresh } = judgeCategories(cats([1, 2, 3]), null, { tracked: [1], ignored: [], today: "2026-12-08" });
  assert.equal(fresh.length, 0);
  assert.deepEqual(Object.keys(state.seen), ["1", "2", "3"]);
  assert.equal(state.candidates.length, 0);
});

test("new games: a category never seen is a candidate once, with its set count, and stays until decided", () => {
  const base = judgeCategories(cats([1, 2]), null, { tracked: [1], ignored: [], today: "2026-12-08" }).state;
  const run = judgeCategories([...cats([1, 2]), { categoryId: 9, name: "x", displayName: "Brand New TCG" }], base, { tracked: [1], ignored: [], today: "2026-12-15", groupsOf: () => 3 });
  assert.deepEqual(run.fresh, [{ categoryId: 9, name: "Brand New TCG", firstSeen: "2026-12-15", groups: 3 }]);
  // Next week it is no longer fresh, but still waits, with the day it was first seen.
  const next = judgeCategories(cats([1, 2, 9]), run.state, { tracked: [1], ignored: [], today: "2026-12-22" });
  assert.equal(next.fresh.length, 0);
  assert.equal(next.state.candidates[0].firstSeen, "2026-12-15");
  // Listed on the site, or ignored with a reason: gone from the list.
  assert.equal(judgeCategories(cats([1, 2, 9]), next.state, { tracked: [1, 9], ignored: [], today: "2026-12-29" }).state.candidates.length, 0);
  assert.equal(judgeCategories(cats([1, 2, 9]), next.state, { tracked: [1], ignored: [9], today: "2026-12-29" }).state.candidates.length, 0);
});

test("new games: a new category we already list or ignore is never reported", () => {
  const base = judgeCategories(cats([1]), null, { tracked: [1], ignored: [], today: "2026-12-08" }).state;
  assert.equal(judgeCategories(cats([1, 5, 6]), base, { tracked: [1, 5], ignored: [6], today: "2026-12-15" }).fresh.length, 0);
});

test("new games: the ops verdict is amber while a game waits, red when the read stops", () => {
  const now = new Date("2026-12-20T00:00:00Z");
  const s = (o: Partial<NewGamesState>): NewGamesState => ({ checkedAt: "2026-12-15", seen: { "1": "a" }, candidates: [], ...o });
  assert.equal(newGamesVerdict(null, now).status, "warn");
  assert.equal(newGamesVerdict(s({}), now).status, "ok");
  const waiting = newGamesVerdict(s({ candidates: [{ categoryId: 9, name: "Brand New TCG", firstSeen: "2026-12-15", groups: 3 }] }), now);
  assert.equal(waiting.status, "warn");
  assert.match(waiting.detail, /Brand New TCG \(category 9, since 2026-12-15, 3 sets\)/);
  assert.equal(newGamesVerdict(s({ checkedAt: "2026-11-20" }), now).status, "fail");
});

test("new games: the workflow never releases, and the ops monitor has its check", () => {
  const wf = fs.readFileSync(".github/workflows/new-games.yml", "utf8");
  assert.doesNotMatch(wf, /\[deploy\]|\[urgent\]|\[preview\]/i);
  assert.match(fs.readFileSync("scripts/ops-monitor.ts", "utf8"), /check\("New games on TCGplayer"/);
});
