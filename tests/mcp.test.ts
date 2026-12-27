import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { handleRpc, resolveGame, searchSealed, sealedPrices, TOOLS } from "../src/lib/mcp";
import { products, setById } from "../src/lib/data";
import { isPreorder } from "../src/lib/preorders";
import { SITE_URL } from "../src/lib/site";

// The ChatGPT / Claude app (owner, 19 Dec 2026): read-only, store prices only, every link our own page.

test("initialize, list and ping follow MCP", () => {
  const init = handleRpc({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18" } }) as any;
  assert.equal(init.result.protocolVersion, "2025-06-18");
  assert.ok(init.result.capabilities.tools);
  assert.equal(handleRpc({ jsonrpc: "2.0", method: "notifications/initialized" }), null);
  const list = handleRpc({ jsonrpc: "2.0", id: 2, method: "tools/list" }) as any;
  assert.deepEqual(list.result.tools.map((t: any) => t.name), ["search_sealed_products", "get_sealed_prices"]);
  for (const t of TOOLS) assert.equal(t.annotations.readOnlyHint, true);
  assert.deepEqual((handleRpc({ jsonrpc: "2.0", id: 3, method: "ping" }) as any).result, {});
  assert.equal((handleRpc({ jsonrpc: "2.0", id: 4, method: "nope" }) as any).error.code, -32601);
});

test("search finds sealed products and links only our pages", () => {
  const r = searchSealed({ query: "booster box", market: "US", limit: 5 });
  assert.ok(r.results.length > 0);
  for (const x of r.results) assert.ok(x.page.startsWith(`${SITE_URL}/card/`));
  const blob = JSON.stringify(r);
  assert.ok(!/ebay\.|amazon\.|tcgplayer\.com/i.test(blob), "no marketplace links or names in results");
});

test("prices are store-only, cheapest first, with our page", () => {
  const first = searchSealed({ query: "booster box", market: "US", limit: 20 }).results.find((x) => x.cheapestInStock);
  assert.ok(first, "a US booster box in stock");
  const r = sealedPrices({ product: first!.page, market: "US" })!;
  assert.equal(r.page, first!.page);
  assert.ok(r.stores.length > 0);
  for (let i = 1; i < r.stores.length; i++) assert.ok(r.stores[i].price >= r.stores[i - 1].price);
  assert.ok(!r.stores.some((s) => /ebay|amazon|tcgplayer/i.test(s.store)));
  assert.ok(!/https?:\/\/(?!tcgprices\.app)/.test(JSON.stringify(r)), "no outside URL");
  const call = handleRpc({ jsonrpc: "2.0", id: 5, method: "tools/call", params: { name: "get_sealed_prices", arguments: { product: "no-such-thing" } } }) as any;
  assert.equal(call.result.isError, true);
});

test("the route answers POST and refuses a stream", () => {
  const s = readFileSync("src/app/mcp/route.ts", "utf8");
  assert.match(s, /export async function POST/);
  assert.match(s, /status: 405/);
  assert.doesNotMatch(s, /cookies\(|headers\(\)/);
});

test("OpenAI domain-check route: 404 while empty, plain token when set", async () => {
  const { OPENAI_APPS_CHALLENGE } = await import("../src/lib/openai-apps-challenge");
  const { GET } = await import("../src/app/.well-known/openai-apps-challenge/route");
  const res = GET();
  if (OPENAI_APPS_CHALLENGE.trim()) {
    assert.equal(res.status, 200);
    assert.equal(await res.text(), OPENAI_APPS_CHALLENGE.trim());
  } else {
    assert.equal(res.status, 404);
  }
});

test("game filter takes an id or a name, and refuses an unknown one", () => {
  assert.equal(resolveGame("lor"), "lor");
  assert.equal(resolveGame("Lorcana"), "lor");
  assert.equal(resolveGame("Disney Lorcana"), "lor");
  assert.equal(resolveGame(undefined), null);
  assert.equal(resolveGame("zorblax"), undefined);
  const bad = handleRpc({ jsonrpc: "2.0", id: 9, method: "tools/call", params: { name: "search_sealed_products", arguments: { query: "box", game: "zorblax" } } }) as { result: { isError?: boolean } };
  assert.equal(bad.result.isError, true);
});

test("search calls every price of an unreleased set a pre-order, as get_sealed_prices does", (t) => {
  const upcoming = products().filter((p) => p.kind === "sealed" && isPreorder(setById(p.setId)!));
  let checked = 0;
  for (const p of upcoming) {
    const hit = searchSealed({ query: p.name, market: "US", limit: 20 }).results.find((x) => x.product === p.slug);
    if (!hit?.cheapestInStock) continue;
    checked++;
    assert.equal(hit.cheapestInStock.preorder, true, p.name);
    for (const s of sealedPrices({ product: p.slug, market: "US" })!.stores) assert.equal(s.preorder, true, p.name);
  }
  if (!checked) t.skip("no unreleased product has a US store price today");
});
