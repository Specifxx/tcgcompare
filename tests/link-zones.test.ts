import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isOtherZone } from "@/components/Link";

test("links into the parts still served by the singles app are full page loads; our own singles pages are not", () => {
  for (const h of ["/singles/scan", "/singles/sell", "/singles/sell/list", "/singles/about?x=1"]) assert.equal(isOtherZone(h), true, h);
  for (const h of ["/singles", "/singles/pokemon", "/singles/pokemon/base-set/charizard-4-102", "/singles/search?q=x", "/sealed", "https://tcgprices.app/singles/scan"]) assert.equal(isOtherZone(h), false, h);
  assert.match(readFileSync("src/components/Link.tsx", "utf8"), /if \(isOtherZone\(props\.href\)\)[\s\S]*<a href=\{href\}/);
});
