"use client";

// /tools/best-basket (lib/basket-server.ts, 2026-11-25): the shortlist's products, split across stores for the lowest delivered
// total. Everyone sees the total and what it saves; a Premium member sees which store to buy each product from, each store's
// shipping and the one-store order. One prompt at most: the Premium panel under the total, never a pop-up.
import { useEffect, useMemo, useState } from "react";
import { onCartChange, readCart, type CartLine } from "@/lib/cart-list";
import { readStored, trackPremium } from "@/lib/premium-member";
import { money } from "@/lib/format";
import { useMarket } from "@/components/ClientPrefs";
import { CURRENCY } from "@/lib/site-types";
import type { BasketAlternatives, BasketPlan, BasketStoreGroup } from "@/lib/basket-optimize";

import { BASKET_MAX_LINES } from "@/lib/basket-limit";

import { BasketSearch } from "./BasketSearch";
import { listHash, parseHash, readDraft, type Choice, type Item, type Option } from "@/lib/basket-options";

interface Summary {
  options?: Option[];
  totalCents: number;
  itemsCents: number;
  shippingCents: number;
  storeCount: number;
  naiveTotalCents: number;
  savedCents: number;
  matchedCards: number;
  coveredCopies: number;
  unbuyable: { name: string; qty: number }[];
  estimated: boolean;
}

interface Answer {
  premium: boolean;
  summary: Summary;
  products: { slug: string; name: string; image: string | null; qty: number }[];
  missing: string[];
  plan?: BasketPlan;
  alternatives?: BasketAlternatives;
}

const PAGE = /^\/card\/([a-z0-9][a-z0-9-]*)\/?$/;

/** The shortlist's products, one line each (the most copies saved from any one store). */
export function basketLinesFrom(cart: CartLine[]): { slug: string; qty: number }[] {
  const out = new Map<string, number>();
  for (const l of cart) {
    const m = PAGE.exec(l.page ?? "");
    if (!m) continue;
    out.set(m[1], Math.max(out.get(m[1]) ?? 0, l.qty));
  }
  return [...out].map(([slug, qty]) => ({ slug, qty }));
}

function shipText(g: BasketStoreGroup, currency: string): string {
  if (g.freeShipping) return "Free shipping";
  const p = g.postage;
  const pre = p.beyondMeasured || p.upTo ? "up to " : "";
  return `${pre}${money(g.shippingCents, currency)} shipping`;
}

export function BestBasketView() {
  const { market } = useMarket();
  const currency = CURRENCY[market] ?? "USD";
  const [cart, setCart] = useState<CartLine[] | null>(null);
  const [draft, setDraft] = useState<Item[] | null>(null);
  const [names, setNames] = useState<Record<string, string>>({});
  const [choice, setChoice] = useState<Choice>("plan");
  const [incoming, setIncoming] = useState<Item[] | null>(null);
  const [canShare, setCanShare] = useState(false);
  useEffect(() => setCanShare(typeof navigator.share === "function"), []);
  const [copy, setCopy] = useState("");
  useEffect(() => {
    const read = () => setIncoming(parseHash(window.location.hash, BASKET_MAX_LINES));
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  const [temporary, setTemporary] = useState(false);
  const draftKey = "best_basket_v2_" + market;
  const [quote, setQuote] = useState<{ key: string; answer: Answer }>();
  const [retry, setRetry] = useState(0);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");

  useEffect(() => {
    function sync() {
      const rows = readCart();
      const base = basketLinesFrom(rows);
      const stored = readDraft(draftKey, JSON.stringify(base), BASKET_MAX_LINES);
      setCopy("");
      setDraft(stored);
      setCart(rows);
      try {
        const pref = JSON.parse(sessionStorage.getItem(draftKey + "_choice") || "null");
        setChoice(pref?.list === JSON.stringify(stored ?? base) && (pref.id === "singleStore" || pref.id === "twoStores") ? pref.id : "plan");
      } catch { setChoice("plan"); }
    }
    sync();
    return onCartChange(sync);
  }, [draftKey]);

  const base = useMemo(() => basketLinesFrom(cart ?? []), [cart]);
  const lines = draft ?? base;
  function edit(next: Item[] | null) {
    setCopy("");
    setDraft(next);
    setChoice("plan");
    try {
      sessionStorage.removeItem(draftKey + "_choice");
      if (next === null) sessionStorage.removeItem(draftKey);
      else sessionStorage.setItem(draftKey, JSON.stringify({ base: JSON.stringify(base), lines: next }));
      setTemporary(false);
    } catch { setTemporary(true); }
  }
  const key = market + ":" + retry + ":" + lines.map((l) => `${l.slug}:${l.qty}`).join("|");

  const answer = lines.length && lines.length <= BASKET_MAX_LINES && quote?.key === key ? quote.answer : null;
  useEffect(() => {
    if (!lines.length || lines.length > BASKET_MAX_LINES) return;
    let live = true;
    const controller = new AbortController();
    setQuote(undefined);
    setState("loading");
    fetch("/api/basket", {
      signal: controller.signal,
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ market, lines, token: readStored()?.t }),
    })
      .then((r) => (r.ok ? (r.json() as Promise<Answer>) : Promise.reject(r.status)))
      .then((a) => {
        if (!live) return;
        setQuote({ key, answer: a });
        setState("idle");
      })
      .catch(() => live && setState("error"));
    return () => {
      live = false;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, market]);

  if (cart === null) return <div className="mt-6 min-h-[80svh]" aria-busy="true" />; // same height as below, so nothing under it jumps

  function basketUrl() {
    return location.origin + location.pathname + "?utm_source=share&utm_medium=list&utm_campaign=best_basket" + listHash(lines);
  }
  const s = answer?.summary;
  const requested = lines.reduce((n, l) => n + l.qty, 0);
  const partial = s && s.coveredCopies < requested;
  const options = s?.options ?? [];
  const selected = options.find(o => o.id === (partial ? "plan" : choice)) ?? options[0];
  const active = selected?.id ?? "plan";
  const plan = active === "plan" ? answer?.plan : answer?.alternatives?.[active];
  const total = selected ?? s;
  const single = options.find(o => o.storeCount === 1);
  const best = options[0];
  const fmt = (c: number) => money(c, currency);

  return (
    <div className="ce-planner mt-6 min-h-[80svh] space-y-5">
      {incoming && <section className="card p-4 sm:p-5" aria-label="Shared basket">
        <h2 className="font-bold">Shared basket · {incoming.length} {incoming.length === 1 ? "product" : "products"}</h2>
        <p className="mt-1 text-sm">Replace this working basket and check current prices in {market}. Your shortlist stays intact.</p>
        <details className="my-2 text-sm"><summary className="cursor-pointer">Review products</summary>
          <ul>{incoming.map(l => <li key={l.slug} className="break-words">{l.qty} × {l.slug.replace(/-/g, " ")}</li>)}</ul>
        </details>
        <div className="flex flex-wrap items-center gap-4">
          <button className="btn btn-primary min-h-11" type="button" onClick={() => {
            edit(incoming);
            setIncoming(null);
            history.replaceState(history.state, "", location.pathname + location.search);
            trackPremium("basket_imported", { market, products: incoming.length });
          }}>Use shared basket</button>
          <button className="min-h-11 underline" type="button" onClick={() => {
            setIncoming(null);
            history.replaceState(history.state, "", location.pathname + location.search);
          }}>Keep my basket</button>
        </div>
      </section>}
      <section className="card p-4 sm:p-5" aria-label="Your list">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold">Your basket · {market}</h2>
          <span className="text-sm text-muted">{lines.length} / 30 products</span>
        </div>
        {lines.length < BASKET_MAX_LINES && <BasketSearch key={market} market={market} lines={lines} add={p => {
          if (lines.some(l => l.slug === p.slug)) return;
          setNames(prev => ({ ...prev, [p.slug]: p.name }));
          edit([...lines, { slug: p.slug, qty: 1 }]);
          trackPremium("basket_product_added", { market, products: lines.length + 1 });
        }} />}
        {lines.length > BASKET_MAX_LINES && <p role="alert">Reduce this basket to 30 products to compare shipping. Your shortlist stays intact.</p>}
        {!lines.length && <p className="mt-3 text-sm text-muted">Add products above to compare delivered prices. Two or more products let you check whether splitting an order saves money.</p>}
        <ul className="mt-3 divide-y divide-[var(--line,#e5e7eb)]">
          {lines.map((l) => {
            const p = answer?.products.find((x) => x.slug === l.slug);
            return (
              <li key={l.slug} className="flex items-center gap-2 py-2">
                <a href={`/card/${l.slug}`} className="min-w-0 flex-1 break-words text-[15px] underline">{p?.name ?? names[l.slug] ?? l.slug.replace(/-/g, " ")}</a>
                <label className="flex items-center gap-1 text-sm text-muted">
                  Qty
                  <select
                    className="min-h-11 rounded border px-1 py-0.5"
                    value={l.qty}
                    onChange={e => edit(lines.map(row => row.slug === l.slug ? { ...row, qty: Number(e.target.value) } : row))}
                    aria-label={`Quantity of ${p?.name ?? names[l.slug] ?? l.slug.replace(/-/g, " ")}`}
                  >
                    {Array.from({ length: 20 }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
                <button type="button" className="min-h-11 min-w-11 text-xl" aria-label={`Remove ${p?.name ?? names[l.slug] ?? l.slug}`}
                  onClick={() => edit(lines.filter(row => row.slug !== l.slug))}>×</button>
              </li>
            );
          })}
        </ul>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
          <span>Edits here leave <a href="/cart" className="underline">your shortlist</a> unchanged.</span>
          {draft && <button className="min-h-11 underline" type="button" onClick={() => edit(null)}>
            {base.length ? "Reset to shortlist" : "Clear basket"}
          </button>}
        </div>
        {lines.length > 0 && lines.length <= BASKET_MAX_LINES && <div className="mt-2 border-t border-line pt-2">
          <button type="button" className="min-h-11 text-sm font-semibold underline" onClick={async () => {
            const url = basketUrl();
            try {
              await navigator.clipboard.writeText(url);
              setCopy("Copied");
              trackPremium("basket_link_copied", { market, products: lines.length });
            } catch { setCopy(url); }
          }}>Copy basket link</button>
          {canShare && <button type="button" className="ml-4 min-h-11 text-sm font-semibold underline" onClick={async () => {
            const url = basketUrl();
            try {
              await navigator.share({ title: "Compare my basket", text: "Check current prices and shipping for these products", url });
              trackPremium("basket_shared", { market, products: lines.length });
            } catch (error) {
              if ((error as Error)?.name !== "AbortError") setCopy(url);
            }
          }}>Share basket</button>}
          <span className="ml-2 text-xs text-muted" role="status">{copy === "Copied" ? "Copied. " : ""}Shares products and quantities only.</span>
          {copy && copy !== "Copied" && <input aria-label="Copy this basket link" className="block w-full rounded border p-2" value={copy} readOnly onFocus={e => e.target.select()} />}
        </div>}
        {temporary && <p role="status">Browser storage unavailable. Changes only last on this page.</p>}
      </section>

      {lines.length > 0 && lines.length <= BASKET_MAX_LINES && state === "loading" && <p role="status">Checking prices and shipping…</p>}
      {lines.length > 0 && lines.length <= BASKET_MAX_LINES && state === "error" && <p role="alert">Couldn&apos;t price this list. <button type="button" className="underline" onClick={() => setRetry(n => n + 1)}>Try again</button></p>}

      {s && total && (
        <section className="card p-4 sm:p-5" aria-live="polite" aria-busy={state === "loading"}>
          <div className="eyebrow">{partial ? `Partial total · ${s.coveredCopies} of ${requested} items priced` : "Delivered total at stores with shipping data"}</div>
          {answer?.missing.length ? <p className="text-sm">No current listing for {answer.missing.map(x => x.replace(/-/g, " ")).join(", ")}.</p> : null}
          {s.matchedCards ? (
            <>
              {options.length > 1 && !partial && (
                <div role="group" aria-label="Compare order options" className="my-3 grid gap-2 sm:grid-cols-3">
                  {options.map(o => (
                    <button type="button" key={o.id} aria-pressed={o.id === active}
                      className={`rounded-xl border-2 p-3 text-left ${o.id === active ? "border-current bg-black/5" : "border-line"}`}
                      onClick={() => {
                        setChoice(o.id);
                        try {
                          sessionStorage.setItem(draftKey + "_choice", JSON.stringify({ list: JSON.stringify(lines), id: o.id }));
                        } catch { /* The selected plan still works on this page. */ }
                        trackPremium("basket_plan_selected", { market, option: o.id, stores: o.storeCount });
                      }}>
                      <span className="block text-sm font-semibold">{o.storeCount} {o.storeCount === 1 ? "store" : "stores"}{o.id === active ? " ✓" : ""}</span>
                      <strong className="block text-lg tabular-nums">{fmt(o.totalCents)}</strong>
                      <span className="text-xs text-muted">{o.id === "plan" ? "Recommended" : o.totalCents === best.totalCents ? "Same total" : `${fmt(Math.abs(o.totalCents - best.totalCents))} ${o.totalCents > best.totalCents ? "more" : "less"}`}</span>
                    </button>
                  ))}
                </div>
              )}
              {!single && best?.storeCount > 1 && !partial && (
                <p className="my-2 text-sm text-muted">No single store with shipping data has every product in stock.</p>
              )}
              {single && best.storeCount > 1 && single.totalCents > best.totalCents && !partial && (
                <p className="my-2 font-semibold">Splitting across {best.storeCount} stores saves {fmt(single.totalCents - best.totalCents)} compared with one checkout.</p>
              )}
              <p className="mt-1 font-display text-3xl font-bold tracking-tight">{fmt(total.totalCents)}</p>
              <p className="mt-1 text-[15px] text-muted">
                {fmt(total.itemsCents)} in products + {total.shippingCents ? fmt(total.shippingCents) : "free"} shipping
                {!!selected?.topUpCents && ` + ${fmt(selected.topUpCents)} to meet order minimums`} · {total.storeCount} {total.storeCount === 1 ? "store" : "stores"}.
                {total.estimated && " Shipping is estimated. Check the store’s final rate."}
              </p>
              {s.naiveTotalCents > total.totalCents && (
                <p className="mt-2 text-sm font-semibold">Save {fmt(s.naiveTotalCents - total.totalCents)} versus buying each priced item at its lowest sticker price ({fmt(s.naiveTotalCents)} delivered).</p>
              )}
            </>
          ) : (
            <p className="mt-1 text-[15px]">No store we can price shipping for has these in stock right now.</p>
          )}
          {s.unbuyable.length > 0 && (
            <p className="mt-2 text-sm text-muted">Not in stock at a store we can plan with: {s.unbuyable.map((u) => u.name).join(", ")}.</p>
          )}
        </section>
      )}

      {answer && !answer.premium && s && !partial && s.matchedCards > 0 && (
        <section className="card p-4 sm:p-5">
          <h2 className="text-base font-bold">See which store to buy each one from</h2>
          <p className="mt-1 text-[15px] leading-6 text-muted">
            TCG Prices Premium shows the store-by-store plan behind this total, with each store&apos;s shipping, available order options and a buy button per
            product. The cheapest price of every product stays free on its own page.
          </p>
          <a className="btn btn-primary mt-3" href="/premium?from=best-basket" onClick={() => trackPremium("premium_cta", { surface: "best-basket", option: active, products: lines.length })}>
            See Premium
          </a>
        </section>
      )}

      {answer?.premium && plan && plan.stores.length > 0 && (
        <section aria-label="Your plan" className="space-y-3">
          <h2 className="text-lg font-bold">Your plan</h2>
          {plan.stores.map((g) => (
            <div key={g.key} className="card p-4 sm:p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-bold">{g.name}</h3>
                <span className="text-sm text-muted">
                  {fmt(g.subtotalCents)} + {shipText(g, currency)}
                </span>
              </div>
              <ul className="mt-2 space-y-2">
                {g.lines.map((l) => (
                  <li key={l.cardId} className="flex items-center gap-3">
                    <span className="min-w-0 flex-1 break-words text-[15px]">
                      {l.qty > 1 ? `${l.qty} × ` : ""}
                      {l.name}
                    </span>
                    <span className="text-[15px] font-semibold tabular-nums">{fmt(l.unitCents * l.qty)}</span>
                    <a className="btn btn-primary px-3 py-1 text-sm" href={l.url} target="_blank" rel="sponsored nofollow noopener">
                      Buy
                    </a>
                  </li>
                ))}
              </ul>
              {g.topUpCents > 0 && <p className="mt-2 text-sm">Add {fmt(g.topUpCents)} at this store to meet its order minimum.</p>}
              {g.postage.freeFromCents != null && !g.freeShipping && (
                <p className="mt-2 text-sm text-muted">Free shipping from {fmt(g.postage.freeFromCents)} at this store.</p>
              )}
            </div>
          ))}
          {plan.excludedStores.length > 0 && (
            <p className="text-sm text-muted">
              {plan.excludedStores.length} other store{plan.excludedStores.length === 1 ? "" : "s"} with these in stock {plan.excludedStores.length === 1 ? "is" : "are"} left out because we haven&apos;t measured {plan.excludedStores.length === 1 ? "its" : "their"} shipping yet.
            </p>
          )}
        </section>
      )}

      <p className="text-sm leading-6 text-muted">
        Best Basket uses only in-stock store prices our import read in the last 48 hours, never pre-orders, eBay or TCGplayer. Each store is its own checkout,
        and its checkout shows the final price and shipping.
      </p>
    </div>
  );
}
