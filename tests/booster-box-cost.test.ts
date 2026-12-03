import { test } from "node:test";
import assert from "node:assert/strict";
import { boxBuyRows } from "@/lib/game-study";
import { renderPost } from "@/lib/post-render";
import { boosterBoxCost } from "@/content/blog/booster-box-cost";

test("the booster box guide's buy table is one standard, in-stock US store box per game, cheapest first", () => {
  const rows = boxBuyRows();
  assert.equal(new Set(rows.map((r) => r.line.id)).size, rows.length);
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    assert.ok(r.storeCents > 0 && r.storeCount >= 1 && r.ref >= 2000);
    assert.doesNotMatch(r.box.name, /collector|premium|mastery|carbonite|deck|double pack|case|japanese/i);
    if (i) assert.ok(rows[i - 1].storeCents <= r.storeCents);
  }
});

test("the booster box guide renders with no token left and claims no MSRP figure or pack count", () => {
  const p = boosterBoxCost;
  assert.match(p.title, /^How Much Is a Booster Box\?/);
  assert.equal(p.slug, "how-much-does-a-booster-box-cost"); // frozen URL
  const out = [renderPost(p.html), ...(p.faq ?? []).map((f) => renderPost(f.a))].join("\n");
  assert.doesNotMatch(out, /\{\{/);
  assert.doesNotMatch(out, /MSRP (is|of) (about |around )?\$\d/i);
  assert.doesNotMatch(out, /\d+ packs/i);
});
