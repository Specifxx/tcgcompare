"use client";
// A set's booster boxes and sealed with a buy button each, at the top of its
// set page. Reddit posts and searches land on set pages, which listed sealed
// only as tiles: YGO Compare's set page took most of its visitors in October
// and turned 4% of them into a store click. DexCompare (~44%) puts the best
// price and its button on the first screen; this does the same per product,
// in the visitor's market, through /go like every buy button (from=set_quickbuy).
import { useEffect, useState } from "react";
import Link from "@/components/Link";
import { ebaySearchUrl, goHref, subId, tagged } from "@/lib/affiliate";
import { CartAddButton } from "./cart/CartAddButton";
import { perBoxCents } from "@/lib/case-boxes";
import { ebayHomeOf, ebayTurn, type HeldEbay } from "@/lib/ebay-turn";
import { orderable } from "@/lib/product-page";
import { money } from "@/lib/format";
import { MARKET_LABEL, type Market, type Offer } from "@/lib/site-types";
import { useMarket } from "./ClientPrefs";
import { sourceName } from "./PriceTable";

export interface QuickBuyItem {
  id: number;
  slug: string;
  name: string;
  image: string | null;
  /** summaryOf(id).best: the cheapest in-stock offer per market, plus TCGplayer. */
  best: Offer[];
  stores: number;
  /** The booster box's single pack (lib/packs.ts), when the set has one: what one pack costs. */
  pack?: { slug: string; best: Offer[] } | null;
  /** Big ticket rows (lib/big-ticket.ts) only: eBay's own button beside the other one, its held listing while fresh, else a tagged search. */
  ebay?: { query: string; held?: HeldEbay } | null;
  /** A case's booster boxes (lib/case-boxes.ts), when known: shows what one box costs. */
  boxes?: number | null;
}

/**
 * `paidFirst` (singles card pages, owner 2026-12-17: boxes and cases, TCGplayer and eBay rows first): the button is TCGplayer's when
 * it can be ordered, and a cheaper local store in the same currency is named beside it. Without it: the cheapest local store, or TCGplayer when it is cheaper in the same currency.
 */
export function SealedQuickBuy({ items, title, from = "set_quickbuy", paidFirst = false }: { items: QuickBuyItem[]; title: string; from?: string; paidFirst?: boolean }) {
  const { market } = useMarket();
  if (!items.length) return null;
  return (
    <section className="qb" data-quickbuy>
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3">
        <h2 className="sec-h2">{title}</h2>
        <span className="text-xs text-muted">Prices for {MARKET_LABEL[market]} · change market at the top</span>
      </div>
      <ul className="qb-list">
        {items.map((p) => {
          const local = p.best.find((o) => o.market === market && orderable(o) && o.source !== "tcgplayer");
          const tcg = p.best.find((o) => o.source === "tcgplayer" && orderable(o));
          // TCGplayer's when it is the cheaper of the two in the same currency (2026-12-29: a case showed a shop's $1,895 over TCGplayer's $1,115).
          const tcgWins = !!(tcg && local && tcg.currency === local.currency && tcg.cents < local.cents);
          // A big ticket row leads with a button that buys: TCGplayer's, a cheaper shop named beside it (owner, 2026-12-31).
          const paid = paidFirst || !!(p.ebay && tcg && local && tcg.currency === local.currency);
          const o = paid || tcgWins ? tcg ?? local ?? null : local ?? tcg ?? null;
          const cheaper = paid && o === tcg && local && local.currency === tcg.currency && local.cents < tcg.cents ? local : null;
          return (
            <li key={p.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 py-3">
              <span className="qb-photo sm:row-span-2">{p.image && <img src={p.image} alt={p.name} width={80} height={80} loading="lazy" />}</span>
              <Link href={`/card/${p.slug}`} className="col-span-2 font-semibold [overflow-wrap:anywhere] hover:underline sm:col-span-1">{p.name}</Link>
              <div className="col-span-2 min-w-0 [overflow-wrap:anywhere] sm:col-span-1 sm:col-start-2 sm:row-start-2">
                <p className="text-xs text-muted">
                  {o ? <>{o.source === "tcgplayer" ? "" : "From "}<b className="text-lg text-fg tabular-nums">{o.currency === "USD" && market !== "US" ? "US" : ""}{money(o.cents, o.currency)}</b>{o.source === "tcgplayer" ? " on TCGplayer" : ""}</> : "No live price in your market yet"}
                  {cheaper && <> · from {money(cheaper.cents, cheaper.currency)} at a store</>}
                  <Link href={`/card/${p.slug}`} className="link block py-1">{p.stores > 1 ? `Compare ${p.stores} stores` : "Price history"}</Link>
                </p>
                {p.boxes && o && (
                  <p className="text-xs text-muted" data-per-box>
                    {p.boxes} boxes · <b className="tabular-nums text-fg">{o.currency === "USD" && market !== "US" ? "US" : ""}{money(perBoxCents(o.cents, p.boxes), o.currency)}</b> a box
                  </p>
                )}
                {p.pack && <PackLine pack={p.pack} market={market} />}
              </div>
              <div className="col-start-3 row-start-2 flex flex-col items-end gap-2 sm:row-span-2 sm:row-start-1">
              {o?.source === "tcgplayer" ? (
                <span className="inline-flex items-center gap-1 sm:gap-2">
                  <CartAddButton href={tagged(o.url, subId(o.market, "set_quickbuy_cart", p.id), { checkout: true })} productUrl={o.url} storeName={sourceName(o)} title={p.name} priceCents={o.cents} currency={o.currency} image={p.image} className="text-muted" />
                  <a href={goHref(o, p.id, from)} rel="sponsored nofollow noopener" target="_blank" aria-label={`${o.preorder ? "Pre-order" : "Buy now"} ${p.name} at ${sourceName(o)}`} className="btn-soft min-h-11 shrink-0 whitespace-nowrap">
                    {o.preorder ? "Pre-order" : "Buy now"} <span aria-hidden="true">↗</span>
                  </a>
                </span>
              ) : (
                <Link href={`/card/${p.slug}`} className={`${o ? "btn-soft" : "btn-ghost"} min-h-11 px-3 py-1.5`}>{o ? "See prices" : "Compare"}</Link>
              )}
              {p.ebay && <EbayButton id={p.id} name={p.name} ebay={p.ebay} market={market} from={from} />}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** A big ticket row's way to eBay: the held listing with its price while fresh, otherwise a tagged search and no price. */
function EbayButton({ id, name, ebay, market, from }: { id: number; name: string; ebay: NonNullable<QuickBuyItem["ebay"]>; market: Market; from: string }) {
  // The clock is read in the browser: the page is one cached copy.
  const [now, setNow] = useState(0);
  useEffect(() => setNow(Date.now()), []);
  const home = ebayHomeOf(market);
  const held = now ? ebayTurn(ebay.held, market, now) : null;
  const href = goHref({ url: held?.url ?? ebaySearchUrl(ebay.query, home), source: "ebay", market: home }, id, `${from}_ebay`);
  return (
    <a href={href} rel="sponsored nofollow noopener" target="_blank" aria-label={`${name} on eBay`} className="btn-soft min-h-11 shrink-0 whitespace-nowrap">
      eBay{held && <b className="tabular-nums">{held.currency === "USD" && market !== "US" ? "US" : ""}{money(held.cents, held.currency)}</b>} <span aria-hidden="true">↗</span>
    </a>
  );
}

/** "Single pack from $4.49": the pack's cheapest in-stock price in the visitor's market, else TCGplayer's. */
function PackLine({ pack, market }: { pack: NonNullable<QuickBuyItem["pack"]>; market: Market }) {
  const local = pack.best.find((o) => o.market === market && orderable(o) && o.source !== "tcgplayer");
  const tcg = pack.best.find((o) => o.source === "tcgplayer" && orderable(o));
  const o = local ?? tcg;
  if (!o) return null;
  return (
    <p className="text-xs text-muted">
      Single pack{o.preorder ? " pre-order" : ""} from <b className="tabular-nums text-fg">{o.currency === "USD" && market !== "US" ? "US" : ""}{money(o.cents, o.currency)}</b>
      {" · "}
      <Link href={`/card/${pack.slug}`} className="link">compare pack prices</Link>
    </p>
  );
}
