import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { RISE_HEADLINE, RISE_LINE } from "../src/lib/plans";

// The price lock (owner, 2027-01-02: "make it clear that the prices are locked in for premium"; "this is a big selling point"). DECISIONS.md.
const read = (f: string) => readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8");
const page = read("components/plans/PlanPage.tsx");

test("the note leads with the lock, names the normal price, and says what waiting costs", () => {
  assert.equal(RISE_HEADLINE, "Lock in Silver at US$5.99 a month. It never goes up while you stay.");
  for (const w of ["From 1 March 2027", "30% more", "US$7.79 a month instead of US$5.99", "US$64.99 a year instead of US$49.99", "waiting costs you US$21.60 more a year", "rises again every three months", "you keep today's price"]) assert.ok(RISE_LINE.includes(w), w);
  assert.match(read("components/plans/PriceLock.tsx"), /className="pl-keep"/);
  assert.ok(page.lastIndexOf("{note}") < page.indexOf('data-premium-sale=""'), "right under the button, above the offer");
});

test("every paid plan on sale says its own price is locked, and the limits are answered in the open", () => {
  assert.match(page, /className="pl-locked" data-price-lock/);
  const answer = /\["Will my price go up\?", `([^\n]*)`\]/.exec(page)?.[1] ?? "";
  for (const w of ["for as long as you keep your plan", "cancel and join again", "change plan", "one-off pass"]) assert.ok(answer.includes(w), w);
  assert.match(page, /Only a plan locks your price\./);
});

test("no terms page says a running plan's price may rise", () => {
  for (const f of ["app/terms/page.tsx", "app/(site)/terms/page.tsx"]) if (existsSync(new URL(`../src/${f}`, import.meta.url))) assert.doesNotMatch(read(f), /before it applies to your\s+next renewal/);
});
