// th1, the default-theme A/B (lib/theme.ts, lib/xp.ts): the boot script agrees with bootTheme() for every saved value, arm and
// storage state; a saved choice always wins; only a browser with no saved theme joins the test.
import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { THEME_BOOT_SCRIPT, TH1_IN, THEME_KEY, bootTheme } from "../src/lib/theme";
import { XP_TESTS } from "../src/lib/xp";

function run(saved: string | null, arm: string | null, joined: boolean) {
  const store = new Map<string, string>();
  if (saved !== null) store.set(THEME_KEY, saved);
  if (joined) store.set(TH1_IN, "1");
  const attrs = new Map<string, string>();
  if (arm) attrs.set("data-xp-th1", arm);
  const ctx: Record<string, unknown> = {
    localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) },
    document: { documentElement: { getAttribute: (k: string) => attrs.get(k) ?? null, setAttribute: (k: string, v: string) => attrs.set(k, v) } },
  };
  ctx.window = ctx;
  vm.runInNewContext(THEME_BOOT_SCRIPT, ctx);
  return { theme: attrs.get("data-theme"), joined: store.get(TH1_IN) === "1" };
}

test("th1 is a live kit test with light (the site's default) as the control", () => {
  const t = XP_TESTS.find((x) => x.id === "th1");
  assert.ok(t);
  assert.deepEqual(t!.arms, ["light", "dark"]);
});

test("the boot script matches bootTheme, and a saved choice always wins", () => {
  for (const saved of [null, "light", "dark", "junk"]) {
    for (const arm of [null, "dark", "light"]) {
      for (const joined of [false, true]) {
        const r = run(saved, arm, joined);
        const valid = saved === "light" || saved === "dark";
        const inTest = joined || (arm !== null && !valid);
        assert.equal(r.theme, bootTheme(saved, arm, inTest), `${saved} ${arm} ${joined}`);
        if (valid) assert.equal(r.theme, saved);
        if (!joined) assert.equal(r.joined, arm !== null && !valid, "joins only with no saved theme");
      }
    }
  }
});

test("outside the test (no arm on <html>) the site opens light", () => {
  assert.equal(run(null, null, true).theme, "light");
  assert.equal(run(null, null, false).theme, "light");
});
