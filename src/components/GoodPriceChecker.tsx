"use client";
// "Is this a good price?" for one product (lib/good-price.ts): type the price you were quoted, get the verdict against the cheapest
// in-stock store in the visitor's market, and every row that beats it right now (eBay and TCGplayer first, labelled Ad, then every
// store, cheapest first). Nothing is fetched and nothing is stored: the offers come with the page. One event a check, `gp_check`
// {v: verdict, m: market}, once the typed price settles; no price and nothing about the visitor is sent.
import { useEffect, useMemo, useRef, useState } from "react";
import { track } from "@vercel/analytics";
import { money } from "@/lib/format";
import { priceVerdict, type Verdict } from "@/lib/link-check";
import { cheaperRows, isStoreOffer, marketFacts, parsePrice } from "@/lib/good-price";
import { goHref } from "@/lib/affiliate";
import { sourceNameServer } from "@/lib/sources";
import { CURRENCY, MARKETS, MARKET_LABEL, type Market, type Offer } from "@/lib/site-types";
import { useMarket } from "./ClientPrefs";

const TONE: Record<Verdict, string> = {
  best: "border-up/50 text-up",
  good: "border-up/40 text-up",
  typical: "border-ink-700 text-fg",
  high: "border-down/50 text-down",
  unknown: "border-ink-700 text-muted",
};

export function GoodPriceChecker({ offers, productId, name }: { offers: Offer[]; productId: number; name: string }) {
  const { market, setMarket } = useMarket();
  const [text, setText] = useState("");
  const cur = CURRENCY[market];
  const facts = useMemo(() => marketFacts(offers, market, cur), [offers, market, cur]);
  const priceCents = parsePrice(text);
  const m = (c: number) => money(c, cur);
  const verdict = priceCents ? priceVerdict({ priceCents, cheapestCents: facts.cheapestCents, medianCents: facts.medianCents, inStockStores: facts.inStockStores, money: m }) : null;
  const cheaper = priceCents && verdict && verdict.verdict !== "unknown" ? cheaperRows(offers, market, priceCents) : [];
  const withStock = MARKETS.filter((mk) => offers.some((o) => o.market === mk && isStoreOffer(o)));

  // One event per settled check: 900 ms after the last keystroke, and only for a new price or market.
  const sent = useRef("");
  useEffect(() => {
    if (!priceCents || !verdict) return;
    const key = `${market}:${priceCents}`;
    if (key === sent.current) return;
    const t = window.setTimeout(() => {
      sent.current = key;
      try {
        track("gp_check", { v: verdict.verdict, m: market });
      } catch {
        /* analytics never gets in the way */
      }
    }, 900);
    return () => window.clearTimeout(t);
  }, [priceCents, market, verdict]);

  return (
    <section aria-label={`Check a price for ${name}`} className="card-surface p-4 sm:p-6" data-tool="good-price">
      <form onSubmit={(e) => e.preventDefault()} className="flex flex-wrap items-end gap-3">
        <label className="block min-w-0 flex-1 basis-48">
          <span className="mb-1.5 block text-sm font-semibold">The price you were quoted</span>
          <span className="relative block">
            <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted">{cur}</span>
            <input
              inputMode="decimal"
              autoComplete="off"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={facts.cheapestCents != null ? (facts.cheapestCents / 100).toFixed(2) : "0.00"}
              aria-describedby="gp-note"
              className="h-11 w-full min-w-0 rounded-xl border border-ink-700 bg-ink-900 pl-14 pr-3 text-base tabular-nums outline-none focus:border-brand"
            />
          </span>
        </label>
        {withStock.length > 1 && (
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold">Where you buy</span>
            <select value={market} onChange={(e) => setMarket(e.target.value as Market)} className="h-11 rounded-xl border border-ink-700 bg-ink-900 px-3 text-base">
              {withStock.map((mk) => (
                <option key={mk} value={mk}>
                  {MARKET_LABEL[mk]} ({CURRENCY[mk]})
                </option>
              ))}
            </select>
          </label>
        )}
      </form>
      <p id="gp-note" className="mt-1.5 text-xs text-muted">
        {facts.cheapestCents != null
          ? `Cheapest in-stock store in ${MARKET_LABEL[market]}: ${m(facts.cheapestCents)}${facts.cheapestSource ? ` at ${sourceNameServer({ source: facts.cheapestSource, market })}` : ""} (${facts.inStockStores} ${facts.inStockStores === 1 ? "store" : "stores"} in stock). Item price before shipping.`
          : `No store we read has it in stock in ${MARKET_LABEL[market]} right now.`}
      </p>

      <div aria-live="polite">
        {verdict && (
          <div className={`mt-4 rounded-xl border-2 bg-ink-900 px-4 py-3 ${TONE[verdict.verdict]}`}>
            <p className="font-display text-xl font-black">{verdict.headline}</p>
            <p className="mt-1 text-sm leading-6 text-fg">{verdict.detail}</p>
          </div>
        )}
        {cheaper.length > 0 && (
          <div className="mt-4">
            <p className="text-sm font-semibold">
              {cheaper.length} {cheaper.length === 1 ? "place has" : "places have"} it in stock for less right now
            </p>
            <ul className="mt-2 divide-y divide-ink-700 overflow-hidden rounded-xl border border-ink-700">
              {cheaper.map((o, i) => (
                <li key={`${o.source}-${o.url}`} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">
                      {sourceNameServer(o)}
                      {!isStoreOffer(o) && <span className="ml-1.5 rounded border border-line px-1 text-[10px] font-semibold uppercase tracking-wide text-muted">Ad</span>}
                    </span>
                    <span className="block text-xs text-muted">{m(priceCents! - o.cents)} less than your price</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-3">
                    <span className="font-semibold tabular-nums">{money(o.cents, o.currency)}</span>
                    <a href={goHref(o, productId, "goodprice", { pos: i + 1 })} rel="sponsored nofollow noopener" target="_blank" className="btn-soft min-h-11 whitespace-nowrap px-3 py-1.5">
                      link
                    </a>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
