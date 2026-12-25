import { readGold } from "@/lib/gold-file";
import { previewOf } from "@/lib/gold-tools";
import { PeekSwitch, type PeekViews } from "./PeekSwitch";
import { MARKETS } from "@/lib/site-types";

const PEEK_TOOLS = ["movers", "vanishing-stock", "price-gaps"] as const;

/** The home page's look inside Premium (owner, 2026-12-25): the page is one cached copy, so it carries four rows of three Gold
 *  tools for every market and the browser shows the visitor's own. */
export function HomePeek() {
  const markets: Record<string, PeekViews> = {};
  for (const m of MARKETS) {
    const file = readGold(m);
    if (!file) continue;
    // The little price lines are left out: that is weight a home page does not need.
    markets[m] = PEEK_TOOLS.map((id) => {
      const view = previewOf(id, file);
      return { id, view: { ...view, rows: view.rows.slice(0, 4).map(({ spark: _spark, ...r }) => r) } };
    });
  }
  return <PeekSwitch markets={markets} />;
}
