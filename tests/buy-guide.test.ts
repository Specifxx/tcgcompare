import { test } from "node:test";
import assert from "node:assert/strict";
import { buyRows, buyFact } from "@/lib/buy-guide";
import { renderPost } from "@/lib/post-render";
import { WHICH_PRODUCT_POSTS } from "@/content/blog/which-product-to-buy";
import { POSTS } from "@/content/blog";

test("which-product rows are US store prices of released, in-stock products, one per kind, never a box topper or class pack as the box", () => {
  for (const g of ["fab", "swu", "ws", "dg", "ua"]) {
    const rows = buyRows(g);
    assert.equal(new Set(rows.map((r) => r.type)).size, rows.length);
    for (const r of rows) {
      assert.ok(r.storeCents > 0 && r.storeCount >= 1 && r.inStock >= 1);
      assert.doesNotMatch(r.pick.name, /box topper/i);
      if (r.type === "Booster Box") assert.doesNotMatch(r.pick.name, /mastery|precious|carbonite|collector/i);
    }
  }
  assert.deepEqual(buyRows("no-such-game"), []);
  assert.equal(buyFact("buyBox", "no-such-game"), "");
});

test("every which-product guide is listed, renders with no token left, and claims no pack count or forecast", () => {
  for (const p of WHICH_PRODUCT_POSTS) {
    assert.ok(POSTS.includes(p));
    assert.match(p.title, /^Which .+ Should You Buy\?/);
    const out = [renderPost(p.html), ...(p.faq ?? []).map((f) => renderPost(f.a))].join("\n");
    assert.doesNotMatch(out, /\{\{/);
    assert.doesNotMatch(out, /packs per box|\d+ packs|will (rise|fall|go up|drop)/i);
  }
});
