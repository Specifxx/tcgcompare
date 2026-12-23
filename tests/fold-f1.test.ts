import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { XP_BOOT_SCRIPT, XP_TESTS } from "../src/lib/xp";

test("f1: a two-arm xp test, 18 Dec 2026 - ended 20 Dec 06:00Z (owner: show every store), the boot script marks <html data-xp-f1>", () => {
  const t = XP_TESTS.find((x) => x.id === "f1");
  assert.ok(t);
  assert.deepEqual([...t.arms], ["off", "fold"]);
  assert.equal(t.start, "2026-12-18T00:00:00Z");
  assert.equal(t.end, "2026-12-20T06:00:00Z");
  // The boot script stamps every live test's arm on <html> as data-xp-<id> (shared with wt1, the winter look).
  assert.match(XP_BOOT_SCRIPT, /"data-xp-"\+t\[0\]/);
});

test("f1: the first store row never folds; only .f1-rest hides, only in the fold arm", () => {
  const css = readFileSync("src/app/globals.css", "utf8");
  assert.match(css, /html\[data-xp-f1="fold"\] \.f1-rest:not\(\[data-open\]\)/);
  const t = readFileSync("src/components/PriceTable.tsx", "utf8");
  assert.match(t, /const f1Lead = compact \? -1 : shown\.findIndex\(isStore\)/);
  assert.match(t, /i > f1Lead && f1Lead >= 0 && isStore\(o\) \? " f1-rest" : ""/);
});
