import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// The search box offers single cards too (owner, 2027-01-02): at most three, never in place of a product the words found.
test("single cards come from our own singles search, three at most, and a late answer never replaces a newer one", () => {
  const box = readFileSync("src/components/SearchBox.tsx", "utf8");
  assert.match(box, /singlesSearchApi\(/);
  assert.match(box, /singleRows\(j\?\.hits \?\? \[\], 3\)/);
  assert.match(box, /latest\.current/);
});
