import { test } from "node:test";
import assert from "node:assert/strict";
import { renderPost } from "@/lib/post-render";
import { POSTS } from "@/content/blog";
import { priceOf, productsInSet } from "@/lib/data";

// {{sealed:SET}} puts a US$ store beside TCGplayer's US$ market whenever a US store has the product in stock (2026-12-04).
test("the sealed token shows a US$ store price when a US store has the product", () => {
  const sets = new Set<number>();
  for (const p of POSTS) for (const m of p.html.matchAll(/\{\{sealed:(\d+)\}\}/g)) sets.add(Number(m[1]));
  assert.ok(sets.size > 0);
  for (const id of sets) {
    const html = renderPost(`{{sealed:${id}}}`);
    for (const p of productsInSet(id).filter((x) => x.kind === "sealed")) {
      const hasUs = priceOf(p.id).offers.some((o) => o.inStock && o.cents > 0 && o.market === "US" && o.currency === "USD" && !["tcgplayer", "ebay", "amazon"].includes(o.source));
      if (!hasUs) continue;
      const row = html.split("<tr>").find((r) => r.includes(`href="/card/${p.slug}"`));
      assert.ok(row, p.slug);
      const cell = row!.split("<td>")[3];
      assert.match(cell, /^\$/, `${p.slug}: ${cell}`);
    }
  }
});
