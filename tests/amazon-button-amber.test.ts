// The Amazon row's button is the site's own buy button, like every other row (mobile fixes 2026-12-02, DexCompare BUG-02): the amber
// .btn-amazon is gone. The quick view still carries a real "See full page" button.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("the Amazon row's link is the green buy button (owner, 2027-01-02), keeping rel sponsored and its tracked link", () => {
  const table = read("src/components/PriceTable.tsx");
  const row = table.slice(table.indexOf("data-amazon-row"));
  const link = /<a href=\{goHref\(\{ url: amazonUrl[^>]*>/.exec(row)?.[0] ?? "";
  assert.match(link, /className="btn-buy /);
  assert.match(link, /rel="sponsored nofollow noopener"/);
  assert.match(link, /_pinned/);
  assert.doesNotMatch(link, /btn-amazon/);
});

test("no .btn-amazon class is left in the stylesheet", () => {
  const css = read("src/app/globals.css");
  assert.doesNotMatch(css, /\.btn-amazon\s*\{/);
});

test("the quick view has a full-width See full page button, at least 44px tall, pinned under the scrolling prices", () => {
  const qv = read("src/components/QuickView.tsx");
  const link = /<Link href=\{href\}[^>]*data-qv-full-page[^>]*>/.exec(qv)?.[0] ?? "";
  assert.ok(link, "the full-page link exists");
  assert.match(link, /min-h-14/);
  assert.match(link, /w-full/);
  assert.match(link, /btn-primary/);
  assert.match(qv, /See full page: price history and details/);
  assert.equal((qv.match(/data-qv-full-page/g) ?? []).length, 1, "one button, not two");
  // Outside the overflow-y-auto body, so it is on screen without scrolling.
  assert.ok(qv.indexOf("data-qv-full-page") > qv.indexOf("overflow-y-auto"));
});
