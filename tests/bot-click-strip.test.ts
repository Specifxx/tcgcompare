import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripAffiliateParams } from "../src/lib/bot-click";

test("a bot's redirect drops our EPN campaign from an eBay listing URL", () => {
  const out = new URL(stripAffiliateParams("https://www.ebay.com/itm/123?mkevt=1&mkcid=1&mkrid=711-53200-19255-0&campid=5339155912&customid=x&toolid=10001&hash=item1"));
  for (const p of ["mkevt", "mkcid", "mkrid", "campid", "customid", "toolid"]) assert.equal(out.searchParams.has(p), false, p);
  assert.equal(out.searchParams.get("hash"), "item1", "the item itself is kept");
});

test("a bot's redirect drops our Amazon tag, and leaves any other store untouched", () => {
  assert.equal(new URL(stripAffiliateParams("https://www.amazon.com/dp/B000?tag=riftcompare-20&psc=1")).searchParams.has("tag"), false);
  assert.equal(stripAffiliateParams("https://store.example.com/p?campid=1&tag=x"), "https://store.example.com/p?campid=1&tag=x");
  assert.equal(stripAffiliateParams("not a url"), "not a url");
});

test("/go sends a bot on with the tag stripped, and answers HEAD untagged", () => {
  const src = readFileSync(new URL("../src/app/go/route.ts", import.meta.url), "utf8");
  assert.match(src, /looksLikeBot\(req\.headers\) \? stripAffiliateParams\(dest\)/);
  assert.match(src, /export function HEAD\(req: Request\)/);
});
