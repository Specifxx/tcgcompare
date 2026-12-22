// The leaner home page (owner, 2026-12-21: "yes pls lets do some cutting ill take all your reccs"; DECISIONS.md).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { homeLayoutBuy, homeLayoutSeen, mergeShopRow, PREORDER_ROW_MIN, SHOP_ROW_MAX } from "../src/lib/home-layout";
import type { HeroItem } from "../src/lib/sealed-hero";

const item = (slug: string) => ({ slug }) as unknown as HeroItem;

test("one product row: boxes and cases first in their order, then best sellers they lack, never a product twice", () => {
  const row = mergeShopRow([item("a"), item("a-case"), item("b")], [item("b"), item("c"), item("a"), item("d")]);
  assert.deepEqual(row.map((i) => i.slug), ["a", "a-case", "b", "c", "d"]);
  const long = mergeShopRow(Array.from({ length: 10 }, (_, i) => item(`x${i}`)), Array.from({ length: 10 }, (_, i) => item(`y${i}`)));
  assert.equal(long.length, SHOP_ROW_MAX);
});

test("the home page: one product row, a thin pre-order row left out, eight games then all of them, no Penny", () => {
  const page = readFileSync("src/app/page.tsx", "utf8");
  assert.doesNotMatch(page, /id="best-h"/, "no separate best-sellers row");
  assert.match(page, /preorderItems\.length >= PREORDER_ROW_MIN/);
  assert.equal(PREORDER_ROW_MIN, 3);
  assert.doesNotMatch(page, /<MascotGuide/, "Penny removed (2026-12-23: 0.5 taps per 100 home visitors)");
  assert.match(page, /<FlagshipSisters /, "the flagship sister row stays (owner, 2026-12-17)");
  assert.match(page, /<HomeLayoutBeacon layout=\{HOME_LAYOUT\} \/>/);
  const rows = readFileSync("src/components/GameRows.tsx", "utf8");
  assert.match(rows, /export const HOME_GAMES = 8;/);
  assert.match(rows, /All \{all\.length\} games/);
});

test("the layout read: seen once a visit, a buy only in a visit that saw the home page", () => {
  const store = new Map<string, string>();
  (globalThis as unknown as { sessionStorage: unknown }).sessionStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) };
  const sent: [string, Record<string, string>][] = [];
  const send = (n: string, p: Record<string, string>) => void sent.push([n, p]);
  homeLayoutBuy(send);
  assert.equal(sent.length, 0, "no home seen, no goal");
  homeLayoutSeen("v1", send);
  homeLayoutSeen("v1", send);
  homeLayoutBuy(send);
  assert.deepEqual(sent, [["home_layout", { v: "v1", k: "seen" }], ["home_layout", { v: "v1", k: "buy" }]]);
  assert.match(readFileSync("src/components/BuyClickTracker.tsx", "utf8"), /homeLayoutBuy\(/);
});
