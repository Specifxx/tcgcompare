// Premium-only advanced filters (owner, 2026-12-03): visible and padlocked for free visitors, enforced in the effect, measurable.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { LOCKED_FEATURES, upgradeHref } from "../src/lib/feature-lock";

const src = (p: string) => readFileSync(join(process.cwd(), "src", p), "utf8");

test("every locked feature name fits the sign-in source pattern, so a sign-up is attributed to its lock", () => {
  for (const f of Object.keys(LOCKED_FEATURES)) assert.match(f, /^[a-z][a-z_]{1,19}$/);
});

test("the upgrade link goes to /premium, through sign-in first for a visitor with no account", () => {
  assert.equal(upgradeHref("under_market", true), "/premium?from=under_market");
  assert.match(upgradeHref("saved_views", false), /^\/account\?src=saved_views&next=%2Fpremium%3Ffrom%3Dsaved_views$/);
});

test("the bar shows the locks, counts the press, and ignores the Premium controls unless the membership says Premium", () => {
  const bar = src("components/ListControls.tsx");
  assert.match(bar, /LockGlyph/, "free visitors see a padlock");
  assert.match(bar, /pressLocked\(f, pm\.status === "free"\)/, "a press is counted");
  assert.match(bar, /sort === "under" && !adv \? "pop" : sort/, "the under-market sort is enforced, not just hidden");
  assert.match(bar, /const floor = adv \? minUnder : 0/, "the under-market floor is enforced, whatever a shared link carries");
  // The basic controls stay free: no lock on stock, price bands, sets, years or the other sorts.
  assert.doesNotMatch(bar, /lock\("(stock|band|set|year)/);
});

test("the Premium page lists the new features and carries the feature into its funnel events", () => {
  const config = src("lib/plan-config.ts");
  assert.match(config, /Advanced filters/);
  assert.match(config, /Saved views/);
  const events = src("components/plans/MemberPlans.tsx") + src("components/plans/plan-adapter.ts");
  for (const ev of ["premium_view", "premium_trial_click", "premium_checkout_open"]) assert.match(events, new RegExp(`${ev}[^\\n]*feature: lockedFrom\\(\\)`));
});
