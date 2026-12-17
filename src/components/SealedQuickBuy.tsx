"use client";
// A set's booster boxes and sealed with a buy button each, at the top of its
// set page. Reddit posts and searches land on set pages, which listed sealed
// only as tiles: YGO Compare's set page took most of its visitors in October
// and turned 4% of them into a store click. DexCompare (~44%) puts the best
// price and its button on the first screen; this does the same per product,
// in the visitor's market, through /go like every buy button (from=set_quickbuy).
import Link from "@/components/Link";
import { goHref, subId, tagged } from "@/lib/affiliate";
import { CartAddButton } from "./cart/CartAddButton";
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
}

/**
 * `paidFirst` (singles card pages, owner 2026-12-17: boxes and cases, TCGplayer and eBay rows first): the button is TCGplayer's when
 * it can be ordered, and a cheaper local store in the same currency is named beside it. Without it: the cheapest local store.
 */
export function SealedQuickBuy({ items, title, from = "set_quickbuy", paidFirst = false }: { items: QuickBuyItem[]; title: string; from?: string; paidFirst?: boolean }) {
  const { market } = useMarket();
  if (!items.length) return null;
  return (
    <section className="card-surface overflow-hidden" data-quickbuy>
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-ink-800 bg-ink-850 px-4 py-2.5">
        <h2 className="text-base font-bold">{title}</h2>
        <span className="text-xs text-muted">Prices for {MARKET_LABEL[market]} · change market at the top</span>
      </div>
      <ul className="divide-y divide-ink-800">
        {items.map((p) => {
          const local = p.best.find((o) => o.market === market && orderable(o) && o.source !== "tcgplayer");
          const tcg = p.best.find((o) => o.source === "tcgplayer" && orderable(o));
          const o = paidFirst ? tcg ?? local ?? null : local ?? tcg ?? null;
          const cheaper = paidFirst && o === tcg && local && local.currency === tcg.currency && local.cents < tcg.cents ? local : null;
          return (
            <li key={p.id} className="grid grid-cols-[3rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-3 py-3 sm:px-4">
              {p.image ? <img src={p.image} alt={p.name} className="h-12 w-12 object-contain sm:row-span-2" loading="lazy" /> : <span className="h-12 w-12 sm:row-span-2" />}
              <Link href={`/card/${p.slug}`} className="col-span-2 text-sm font-semibold [overflow-wrap:anywhere] hover:underline sm:col-span-1">{p.name}</Link>
              <div className="col-span-2 min-w-0 [overflow-wrap:anywhere] sm:col-span-1 sm:col-start-2 sm:row-start-2">
                <p className="text-xs text-muted">
                  {o ? <><b className="text-base text-fg tabular-nums">{o.currency === "USD" && market !== "US" ? "US" : ""}{money(o.cents, o.currency)}</b> at {sourceName(o)}</> : "No live price in your market yet"}
                  {cheaper && <> · from {money(cheaper.cents, cheaper.currency)} at {sourceName(cheaper)}</>}
                  <Link href={`/card/${p.slug}`} className="link block py-1">{p.stores > 1 ? `Compare ${p.stores} stores` : "Price history"}</Link>
                </p>
                {p.pack && <PackLine pack={p.pack} market={market} />}
              </div>
              {o ? (
                <span className="col-start-3 row-start-2 inline-flex items-center gap-1 sm:row-span-2 sm:row-start-1 sm:gap-2">
                  <CartAddButton href={tagged(o.url, subId(o.market, "set_quickbuy_cart", p.id), { checkout: true })} productUrl={o.url} storeName={sourceName(o)} title={p.name} priceCents={o.cents} currency={o.currency} image={p.image} className="text-muted" />
                  <a href={goHref(o, p.id, from)} rel="sponsored nofollow noopener" target="_blank" aria-label={`${o.preorder ? "Pre-order" : "Buy now"} ${p.name} at ${sourceName(o)}`} className="btn-soft min-h-11 shrink-0 whitespace-nowrap">
                    {o.preorder ? "Pre-order" : "Buy now"} <span aria-hidden="true">↗</span>
                  </a>
                </span>
              ) : (
                <Link href={`/card/${p.slug}`} className="btn-ghost col-start-3 row-start-2 min-h-11 px-3 py-1.5 sm:row-span-2 sm:row-start-1">Compare</Link>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** "Single pack from $4.49 at Store": the pack's cheapest in-stock price in the visitor's market, else TCGplayer's. */
function PackLine({ pack, market }: { pack: NonNullable<QuickBuyItem["pack"]>; market: Market }) {
  const local = pack.best.find((o) => o.market === market && orderable(o) && o.source !== "tcgplayer");
  const tcg = pack.best.find((o) => o.source === "tcgplayer" && orderable(o));
  const o = local ?? tcg;
  if (!o) return null;
  return (
    <p className="text-xs text-muted">
      Single pack{o.preorder ? " pre-order" : ""} <b className="tabular-nums text-fg">{o.currency === "USD" && market !== "US" ? "US" : ""}{money(o.cents, o.currency)}</b> at {sourceName(o)}
      {" · "}
      <Link href={`/card/${pack.slug}`} className="link">compare pack prices</Link>
    </p>
  );
}
