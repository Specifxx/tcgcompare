// COLLECTOR 2026 WRAPPED, TCG Prices' numbers (lib/wrapped-card.ts draws them), from the visitor's own collection in this
// browser (lib/vault.ts), valued the way /collection values it. Pure: tests/wrapped.test.ts.
//
// One currency per card: prices are never converted, so the stats come from the market holding the most units (cards are
// always the US market, TCGplayer's US$ figure). Sealed products carry no game, so the favourite game counts single cards only.
import { WRAPPED_YEAR, type WrappedStats } from "./wrapped-card";
import { gameName, isCardId, parseCardId } from "./card-collection";
import type { ValuedItem } from "./vault";

const yearStart = Date.UTC(WRAPPED_YEAR, 0, 1);
const yearEnd = Date.UTC(WRAPPED_YEAR + 1, 0, 1);

export function collectionWrappedStats(all: ValuedItem[]): WrappedStats | null {
  if (!all.length) return null;
  const units = new Map<string, number>();
  for (const i of all) units.set(i.market, (units.get(i.market) ?? 0) + i.qty);
  const market = [...units.entries()].sort((a, b) => b[1] - a[1])[0][0];
  const items = all.filter((i) => i.market === market);
  const currency = items[0].currency;
  let total = 0;
  let added = 0;
  let value = 0;
  let sealedValue = 0;
  let paid = 0;
  let paidNow = 0;
  const byMonth = new Array<number>(12).fill(0);
  const byGame = new Map<string, number>();
  let top: WrappedStats["top"] = null;
  let riser: WrappedStats["riser"] = null;
  let cards = 0;
  for (const i of items) {
    total += i.qty;
    const card = isCardId(i.id);
    if (card) {
      cards += i.qty;
      const g = parseCardId(i.id)?.game;
      if (g) byGame.set(g, (byGame.get(g) ?? 0) + i.qty);
    }
    const at = Date.parse(i.addedAt);
    if (Number.isFinite(at) && at >= yearStart && at < yearEnd) {
      added += i.qty;
      byMonth[new Date(at).getUTCMonth()] += i.qty;
    }
    if (i.nowCents == null) continue;
    const row = i.nowCents * i.qty;
    value += row;
    if (!card) sealedValue += row;
    if (!top || i.nowCents > top.cents) top = { name: i.name, cents: i.nowCents, image: i.image ?? null };
    if (i.addedCents > 0) {
      paid += i.addedCents * i.qty;
      paidNow += row;
      const pct = ((i.nowCents - i.addedCents) / i.addedCents) * 100;
      if (pct > 0 && row >= 100 && (!riser || pct > riser.pct)) riser = { name: i.name, pct };
    }
  }
  const fav = [...byGame.entries()].sort((a, b) => b[1] - a[1])[0];
  const maxMonth = Math.max(...byMonth);
  return {
    noun: cards === total ? "cards" : "items",
    units: total,
    addedThisYear: added,
    valueCents: value,
    currency,
    top,
    riser,
    sincePct: paid > 0 ? Math.round(((paidNow - paid) / paid) * 1000) / 10 : null,
    favourite: fav && byGame.size > 1 ? { label: "game", name: gameName(fav[0]) } : null,
    spread: byGame.size,
    sealedShare: value > 0 ? sealedValue / value : null,
    busiestMonth: added >= 3 && maxMonth > 0 ? byMonth.indexOf(maxMonth) : null,
  };
}
