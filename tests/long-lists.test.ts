import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// DECISIONS.md, "Long lists are sent once" (2026-12-22): a long list drawn by a server component goes out twice, as HTML and as
// React's data. Google reads the first 2 MB of a page, so the longest list on the site is a client component fed plain values.
test("the longest list is a client component, so a page sends it once", () => {
  assert.match(readFileSync("src/components/TileList.tsx", "utf8"), /^"use client";/);
  assert.match(readFileSync("src/components/FilterGrid.tsx", "utf8"), /<TileList/);
});
