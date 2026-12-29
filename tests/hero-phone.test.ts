// The home page's first screen (owner, 2026-12-29; DECISIONS.md): it says it is a price comparison site.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");

test("the first screen says price comparison above its headline, and each price says how many stores it was picked from", () => {
  assert.match(read("app/page.tsx"), /<CompareTag>Price comparison site · [\s\S]*?<h1 /);
  assert.match(read("components/home/ShopShelves.tsx"), /-stores"/);
  assert.match(read("styles/shop.css"), /\.cmp-tag/);
});
