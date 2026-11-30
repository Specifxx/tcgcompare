// "Which <game> product should I buy?" guides (owner, 2026-11-30: "useful guides to get our seo up"; the core update rewards
// pages that help someone decide). For one game: each kind of sealed product, the newest one a US store has in stock today,
// its cheapest US store price, TCGplayer's market price and how many US stores have it. Read through {{study:buy:<game>}} and
// {{fact:buy…:<game>}} tokens (lib/post-render.ts), so the guide is today's data with no edit. US store prices only, never
// eBay, Amazon or TCGplayer as "the store price", never converted; no pack count is claimed anywhere. Pure over the catalogue.
import { priceOf, products, refCents, setById } from "./data";
import { LINES } from "./lines";
import { money } from "./format";
import { shortName } from "./names";
import { escapeHtml } from "./html";
import { usStoreLow } from "./hub-snippet";
import type { Offer, Product } from "./site-types";

/** The kinds a buyer chooses between, in the order a new player meets them, with the words a guide uses. */
export const BUY_KINDS: { type: string; label: string }[] = [
  { type: "Starter Deck", label: "Starter deck" },
  { type: "Deck", label: "Ready-to-play deck" },
  { type: "Booster Pack", label: "Booster pack" },
  { type: "Booster Box", label: "Booster box" },
  { type: "Bundle", label: "Bundle" },
  { type: "Collection", label: "Collection or gift box" },
  { type: "Prerelease", label: "Prerelease kit" },
  { type: "Deck Display", label: "Deck display" },
  { type: "Case", label: "Case" },
];

export interface BuyRow {
  type: string;
  label: string;
  /** The newest released product of this kind a US store has in stock (ties: the cheaper store price). */
  pick: Product;
  set: string;
  released: string;
  storeCents: number;
  storeCount: number;
  refCents: number | null;
  /** How many products of this kind a US store has in stock today. */
  inStock: number;
}

/** Not what a buyer means by a game's booster box or pack: class and premium editions, box toppers, other languages. */
const NOT_STANDARD = /mastery|precious|carbonite|collector|jumbo|japanese|\(jp\)|korean|chinese/i;
const NEVER = /box topper|empty|sleeves|playmat|binder/i;

const usStores = (offers: readonly Offer[]): Offer[] => offers.filter((o) => usStoreLow([o]) != null);

export function buyRows(lineId: string, today = new Date().toISOString().slice(0, 10)): BuyRow[] {
  const line = LINES.find((l) => l.id === lineId);
  if (!line) return [];
  const out: BuyRow[] = [];
  for (const k of BUY_KINDS) {
    const cands = products()
      .filter((p) => p.kind === "sealed" && p.sealedType === k.type && !NEVER.test(p.name))
      .filter((p) => !/^Booster (Box|Pack)$/.test(k.type) || !NOT_STANDARD.test(p.name))
      .map((p) => ({ p, s: setById(p.setId) }))
      .filter(({ s }) => !!s && s.line === line.id && !s.upcoming && !!s.releasedOn && s.releasedOn <= today)
      .map(({ p, s }) => ({ p, s: s!, stores: usStores(priceOf(p.id).offers) }))
      .filter((x) => x.stores.length > 0)
      .map((x) => ({ ...x, low: Math.min(...x.stores.map((o) => o.cents)) }));
    if (!cands.length) continue;
    cands.sort((a, b) => b.s.releasedOn!.localeCompare(a.s.releasedOn!) || a.low - b.low);
    const top = cands[0];
    out.push({
      type: k.type,
      label: k.label,
      pick: top.p,
      set: top.s.name,
      released: top.s.releasedOn!,
      storeCents: top.low,
      storeCount: new Set(top.stores.map((o) => o.source)).size,
      refCents: refCents(top.p.id) ?? null,
      inStock: cands.length,
    });
  }
  return out;
}

export function buyTable(lineId: string): string {
  const rows = buyRows(lineId);
  if (!rows.length) return "";
  const tr = rows
    .map(
      (r) =>
        `<tr><td>${escapeHtml(r.label)}</td><td><a href="/card/${r.pick.slug}">${escapeHtml(shortName(r.pick.name))}</a></td><td><b>${money(r.storeCents)}</b></td><td>${r.refCents != null ? money(r.refCents) : "—"}</td><td>${r.storeCount}</td><td>${r.inStock}</td></tr>`,
    )
    .join("");
  return `<table><thead><tr><th>Product</th><th>Newest in stock</th><th>Cheapest US store</th><th>TCGplayer market</th><th>US stores with it</th><th>All in stock</th></tr></thead><tbody>${tr}</tbody></table>`;
}

/** One figure for a guide's prose: "buyBox:fab" (name of the newest box in stock), "buyBoxPrice", "buyBoxStores",
 *  "buyStarter", "buyStarterPrice", "buyKinds". Empty when the data has none, so a sentence never shows a made-up value. */
export function buyFact(k: string, lineId: string): string {
  const rows = buyRows(lineId);
  const of = (type: string) => rows.find((r) => r.type === type);
  const box = of("Booster Box");
  const st = of("Starter Deck") ?? of("Deck");
  switch (k) {
    case "buyKinds": return rows.length ? String(rows.length) : "";
    case "buyBox": return box ? escapeHtml(shortName(box.pick.name)) : "";
    case "buyBoxPrice": return box ? money(box.storeCents) : "";
    case "buyBoxStores": return box ? String(box.storeCount) : "";
    case "buyStarter": return st ? escapeHtml(shortName(st.pick.name)) : "";
    case "buyStarterPrice": return st ? money(st.storeCents) : "";
    default: return "";
  }
}
