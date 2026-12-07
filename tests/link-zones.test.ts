import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isOtherZone } from "@/components/Link";

test("links into the singles app are full page loads, never client navigation", () => {
  for (const h of ["/singles", "/singles/", "/singles/scan", "/singles?x=1", "/singles#a"]) assert.equal(isOtherZone(h), true, h);
  for (const h of ["/singles-guide", "/sealed", "/", "https://tcgprices.app/singles"]) assert.equal(isOtherZone(h), false, h);
  assert.match(readFileSync("src/components/Link.tsx", "utf8"), /if \(isOtherZone\(props\.href\)\)[\s\S]*<a href=\{href\}/);
});
