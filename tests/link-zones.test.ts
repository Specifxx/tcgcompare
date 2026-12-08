import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isOtherZone } from "@/components/Link";

test("links to the singles routes that are not pages are full page loads; the singles pages (scanner and sell desk too) are not", () => {
  for (const h of ["/singles/api/open/search?q=x", "/singles/out/tcgplayer?u=x", "/singles/about?x=1", "/singles/sitemap.xml"]) assert.equal(isOtherZone(h), true, h);
  for (const h of ["/singles/scan", "/singles/sell", "/singles/sell/list", "/singles", "/singles/pokemon", "/singles/pokemon/base-set/charizard-4-102", "/singles/search?q=x", "/sealed", "https://tcgprices.app/singles/scan"]) assert.equal(isOtherZone(h), false, h);
  assert.match(readFileSync("src/components/Link.tsx", "utf8"), /if \(isOtherZone\(props\.href\)\)[\s\S]*<a href=\{href\}/);
});
