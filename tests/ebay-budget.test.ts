import { test } from "node:test";
import assert from "node:assert/strict";
import { dailyCapFromEnv, MAX_DAILY_CAP, pacificDay, pacificMonday, runBudget, wargameDue } from "@/lib/import/ebay-budget";

test("the quota day is Pacific: 07:30 UTC on 9 Dec is still 8 Dec in Los Angeles", () => {
  assert.equal(pacificDay(new Date("2026-12-09T07:30:00Z")), "2026-12-08");
  assert.equal(pacificDay(new Date("2026-12-09T08:30:00Z")), "2026-12-09");
  assert.equal(pacificMonday(new Date("2026-12-09T20:00:00Z")), "2026-12-07");
});

test("the cap: off unless set, never above 4,600", () => {
  assert.equal(dailyCapFromEnv(undefined), 0);
  assert.equal(dailyCapFromEnv("0"), 0);
  assert.equal(dailyCapFromEnv("9999"), MAX_DAILY_CAP);
  assert.equal(MAX_DAILY_CAP, 4600);
});

test("WargameCompare's Monday run is held for until it has spent this week", () => {
  const mon = new Date("2026-12-14T18:00:00Z"); // Pacific Monday 10:00
  const tue = new Date("2026-12-15T18:00:00Z");
  const wed = new Date("2026-12-16T18:00:00Z");
  assert.equal(wargameDue(mon, ["2026-12-07"]), true);
  assert.equal(wargameDue(tue, ["2026-12-07"]), true, "a late Monday run can land on Tuesday");
  assert.equal(wargameDue(tue, ["2026-12-14"]), false);
  assert.equal(wargameDue(wed, ["2026-12-07"]), false, "no hold after Tuesday");
  assert.equal(wargameDue(mon, null), true, "unreadable: hold");
});

test("runBudget: per-run share, own day, live remaining less the reserve and Wargame's hold", () => {
  assert.equal(runBudget({ dailyCap: 0, usedToday: 0, remaining: 5000, wargameDue: false }), 0);
  assert.equal(runBudget({ dailyCap: 4600, usedToday: 0, remaining: 5000, wargameDue: false }), 1610);
  assert.equal(runBudget({ dailyCap: 4600, usedToday: 4000, remaining: 1000, wargameDue: false }), 600);
  assert.equal(runBudget({ dailyCap: 4600, usedToday: 0, remaining: 400, wargameDue: false }), 100);
  // a Wargame day: the keyset keeps 3,100 for Wargame + the reserve
  assert.equal(runBudget({ dailyCap: 4600, usedToday: 1610, remaining: 3390, wargameDue: true }), 290);
  assert.equal(runBudget({ dailyCap: 4600, usedToday: 1900, remaining: null, wargameDue: true }), 0);
  // never a total past 5,000 with Wargame's 2,500: own spend on a hold day stops at 1,900
  let used = 0;
  let remaining = 5000;
  for (let run = 0; run < 6; run++) {
    const b = runBudget({ dailyCap: 4600, usedToday: used, remaining, wargameDue: true });
    used += b;
    remaining -= b;
  }
  assert.ok(used <= 1900 && remaining - 300 >= 2500, `TCG Prices ${used}, left ${remaining}`);
});

test("demand: buy clicks lead, recent clicks count twice, a view is a tenth of a click", async () => {
  const { demandScores } = await import("@/lib/import/ebay-demand");
  const s = demandScores({ clicks: { a: [3, 1] }, views: { "/card/b": [20, 5] } }, [{ id: 1, slug: "a" }, { id: 2, slug: "b" }, { id: 3, slug: "c" }]);
  assert.equal(s.get(1), 5);
  assert.equal(s.get(2), 2);
  assert.equal(s.has(3), false);
});
