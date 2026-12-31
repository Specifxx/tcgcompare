// "See what's moving before you buy" (owner, 2026-12-28): the home page's one section of moving prices.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readGold } from "../src/lib/gold-file";
import { boardAt, movingBoards, MOVING_MIN, MOVING_ROWS, type MovingItem } from "../src/lib/home-moving";
import { MARKETS } from "../src/lib/site-types";

const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");
const boards = src("components/home/MovingBoards.tsx");
const items = (n: number): MovingItem[] => Array.from({ length: n }, (_, i) => ({ slug: `box-${i + 1}`, name: `Box ${i + 1}`, set: "Set", image: null, cents: 10000, currency: "USD" }));
const data = (n: number) => ({ gold: null, savings: items(n).map((i, k) => ({ ...i, pct: 10 + k })), vs: "market" as const, backs: items(n) });

test("up to seven boards in the owner's order in every market, each with real rows", () => {
  const ids = ["cases", "movers", "vanishing-stock", "price-gaps", "savings", "price-drops", "back"];
  for (const m of MARKETS) {
    const all = movingBoards({ ...data(6), gold: readGold(m) });
    assert.deepEqual(all.map((b) => b.id), ids.filter((id) => all.some((b) => b.id === id)), m);
    for (const b of all) {
      assert.ok(b.rows.length >= MOVING_MIN && b.rows.length <= MOVING_ROWS, `${m} ${b.id}`);
      for (const r of b.rows) {
        assert.match(r.slug, /^[a-z0-9-]+$/);
        assert.ok(r.price && r.badge && !/undefined|NaN/.test(r.price + r.badge), r.slug);
      }
    }
  }
});

test("a board with fewer than three real products is not drawn", () => {
  assert.deepEqual(movingBoards(data(2)), []);
  const all = movingBoards(data(3));
  assert.deepEqual(all.map((b) => b.id), ["savings", "back"]);
  assert.equal(all[0].rows[0].badge, "10% under market");
});

test("a drop really is a drop", () => {
  for (const m of MARKETS) for (const r of movingBoards({ ...data(0), gold: readGold(m) }).find((b) => b.id === "price-drops")?.rows ?? []) assert.match(r.badge, /^[-\u2212]\d+%$/, `${m} ${r.slug}`);
});

test("without a plan the prepared boards read two rows, as before; savings, drops and restocks stay free", () => {
  for (const b of movingBoards({ ...data(4), gold: readGold("US") })) assert.equal(b.free, ["movers", "vanishing-stock", "price-gaps"].includes(b.id) ? 2 : null, b.id);
});

test("the boards change calmly on one still stage: in place, one change at a time, none played on a fast flick (owner, 2026-12-29)", () => {
  const stage = src("components/home/use-moving-stage.ts");
  assert.deepEqual([-1, 0, 0.2, 0.5, 0.99, 3].map((p) => boardAt(p, 6)), [0, 0, 1, 3, 5, 5]);
  assert.match(boards, /useMovingStage\(count, /);
  assert.doesNotMatch(boards + stage, /setInterval|scrollIntoView|preventDefault\(\);\s*scroll/);
  assert.match(stage, /const GAP_MS = 900;/, "a board stays long enough to be seen");
  assert.match(stage, /set\(want\)/, "straight to the board the scroll rests on, never through the ones between");
  assert.match(stage, /prefers-reduced-motion: reduce/, "plain tabs, nothing pinned");
  for (const re of [/role="tablist"/, /role="tab"/, /role="tabpanel"/, /aria-selected=/, /ArrowRight/, /ArrowLeft/]) assert.match(boards, re);
});
