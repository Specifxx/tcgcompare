// A shop price a week ago, for My collection's "what moved this week" (lib/week-ago.ts).
import test from "node:test";
import assert from "node:assert/strict";
import { weekAgo } from "../src/lib/week-ago";

test("the price that stood a week ago, carried forward from the last change", () => {
  assert.equal(weekAgo([[80, 500], [90, 600], [98, 700]], 700, 100), 600);
  assert.equal(weekAgo([[80, 500]], 500, 100), 500);
});
test("nothing when the basis differs, no shop had it, or the record is too young", () => {
  assert.equal(weekAgo([[80, 500]], 480, 100), undefined);
  assert.equal(weekAgo([[80, 500], [90, 0], [98, 700]], 700, 100), undefined);
  assert.equal(weekAgo([[98, 700]], 700, 100), undefined);
  assert.equal(weekAgo(undefined, 700, 100), undefined);
});
