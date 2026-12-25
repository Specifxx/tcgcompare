// The header's shortlist icon opens a drawer that is empty for nearly everyone: the rows' save button has been off since
// 12 December 2026 (CART_ADD_ON). Until 23 December the drawer told people to tap that button.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { CART_ADD_ON } from "../src/components/cart/CartAddButton";
import { EMPTY_SHORTLIST } from "../src/components/cart/CartDrawer";

const read = (f: string) => readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8");
const SHOWN = ["components/cart/CartDrawer.tsx", "components/cart/CartListView.tsx", "app/cart/page.tsx"];

test("while the save button is off, nothing tells a visitor to tap it", () => {
  assert.equal(CART_ADD_ON, false, "switched on again: say how to save a price in the empty shortlist, and drop this test");
  for (const f of SHOWN) assert.doesNotMatch(read(f), /Tap Save|beside any store|from any product page/, f);
  assert.match(EMPTY_SHORTLIST, /Its totals are free\.$/, "which stores to buy from is Premium's: only the totals are promised");
});

test("an empty shortlist leads to Best Basket, which has its own product search", () => {
  for (const f of SHOWN.slice(0, 2)) {
    assert.match(read(f), /\{EMPTY_SHORTLIST\}/, f);
    assert.match(read(f), /href="\/tools\/best-basket"/, f);
  }
  assert.ok(existsSync(new URL("../src/app/tools/best-basket/page.tsx", import.meta.url)));
  assert.match(read("components/basket/BestBasketView.tsx"), /<BasketSearch/, "a visitor with no shortlist can still fill a basket there");
});
