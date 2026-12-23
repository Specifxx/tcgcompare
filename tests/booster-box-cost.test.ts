import { test } from "node:test";
import assert from "node:assert/strict";
import { boxAnswer, boxBuyRows, type BoxBuyRow } from "@/lib/game-study";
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

test("the guide opens with the games people ask about, in the guide's order, and only prices a second store backs", () => {
  const row = (id: string, short: string, cents: number, backed = true) => ({ line: { id, short }, box: { slug: `${id}-box`, name: `${short} New Set Booster Box`, setId: -1 }, storeCents: cents, storeCount: 2, ref: cents, backed }) as unknown as BoxBuyRow;
  const rows = [row("c", "Gamma", 4099), row("b", "Beta & Co", 10495), row("a", "Alpha", 14999), row("d", "Delta", 2500, false)];
  const text = (ids: string[], day: string | null = "22 December 2026") => boxAnswer(rows, ids, day).replace(/<[^>]+>/g, "");
  assert.equal(text(["a", "b", "c"]), "The newest booster box costs $149.99 for Alpha (Alpha New Set Booster Box), $104.95 for Beta &amp; Co (Beta &amp; Co New Set Booster Box), and $40.99 for Gamma (Gamma New Set Booster Box), at each game's cheapest US store on 22 December 2026.");
  // One store alone, or a game with no box in stock, is not said; none left says nothing.
  assert.equal(text(["a", "d", "none"], null), "The newest booster box costs $149.99 for Alpha (Alpha New Set Booster Box), at each game's cheapest US store today.");
  assert.equal(text(["d"]), "");
  assert.match(boxAnswer(rows, ["a"], null), /<a href="\/card\/a-box">/);
  assert.match(renderPost(boosterBoxCost.html), /<strong>Short answer:<\/strong> The newest booster box costs \$[\d,.]+ for /);
});
