// The home page's leaner layout (owner, 2026-12-21: "yes pls lets do some cutting ill take all your reccs"; DECISIONS.md).
// Pure helpers, safe in the browser: the one product row, the pre-order row's floor, and the layout's name for the before/after read.
import type { HeroItem } from "@/lib/sealed-hero";

/** The layout's name in the `home_layout` event. Change it when the home's blocks change, so each layout is read on its own. */
export const HOME_LAYOUT = "lean-2026-12-21";

/** A pre-order row with fewer products than this is left out: the hero's pill and the strip already link the release. */
export const PREORDER_ROW_MIN = 3;

/** How many products the one row carries. */
export const SHOP_ROW_MAX = 14;

/** The one product row: boxes and cases first, in their own order, then the best sellers they lack. Never a product twice. */
export function mergeShopRow(boxes: HeroItem[], bestSellers: HeroItem[], max = SHOP_ROW_MAX): HeroItem[] {
  const seen = new Set<string>();
  const out: HeroItem[] = [];
  for (const i of [...boxes, ...bestSellers]) {
    if (seen.has(i.slug)) continue;
    seen.add(i.slug);
    out.push(i);
    if (out.length >= max) break;
  }
  return out;
}

const KEY = "home_layout";

/** Counted once a visit when the home page is drawn: the visit saw this layout. */
export function homeLayoutSeen(layout: string, send: (name: string, props: Record<string, string>) => void) {
  try {
    if (sessionStorage.getItem(KEY) === layout) return;
    sessionStorage.setItem(KEY, layout);
  } catch {
    return;
  }
  send(KEY, { v: layout, k: "seen" });
}

/** A buy click in a visit that saw the home page: its layout's goal. buy_click is at Vercel's 16-property cap, so it is its own event. */
export function homeLayoutBuy(send: (name: string, props: Record<string, string>) => void) {
  let layout: string | null = null;
  try {
    layout = sessionStorage.getItem(KEY);
  } catch {}
  if (layout) send(KEY, { v: layout, k: "buy" });
}
