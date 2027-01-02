"use client";
// The price rows: every offer for the visitor's market, cheapest in-stock
// first, each with a tracked buy button. TCGplayer and eBay US stay listed in
// every market as the reference ("≈" converted at the day's ECB rate).
// Out-of-stock rows fold behind a button, as on RiftCompare: they are the
// last thing a buyer needs and used to push the live prices off the screen.
// Row order is lib/price-rows.ts, shared with the phone buy block.
import { DEAL_LABEL, buyButtonClass, checkButtonLabel, isPartnerRow } from "@/lib/buy-button";
import { storeCounts } from "@/lib/product-page";
import { Fragment, useEffect, useState } from "react";
import { track } from "@vercel/analytics";
import { xpSeen } from "@/lib/xp";
import { AmazonPrice, AMAZON_PRICE_DISCLAIMER } from "./AmazonPrice";
import type { AmazonCell } from "@/lib/amazon-live";
import { SITE } from "@/site.config";
import { CURRENCY, MARKETS, MARKET_LABEL, type Market, type Offer } from "@/lib/site-types";
import { money } from "@/lib/format";
import { Flag } from "./Flag";
import { RegionSelect } from "./RegionLine";
import { ebaySearchUrl, goHref, isPaidSource, subId, tagged } from "@/lib/affiliate";
import { CartAddButton } from "./cart/CartAddButton";
import { deliveredTotalOf, priceRows, priceSummary, type PriceSummary } from "@/lib/price-rows";
import { setShipMode, useShipMode } from "@/lib/ship-mode";
import { useMarket } from "./ClientPrefs";
import { ReportPrice } from "./ReportForms";
import { StoreVote } from "./StoreVote";
import { LiveAgo } from "./LiveAgo";
import { ago } from "@/lib/format";
import { TcgSaleChip } from "@/components/TcgSaleChip";
import { estimateBelowLowest } from "@/lib/estimate";
import { applyFilter, folds, openRange } from "@/lib/row-filter";
import { RowFold, RowTools, useAnchor, useRowFilter } from "./RowFilter";
import { StoreSpotlight } from "./advertise/StoreSpotlight";

const NAMES: Record<string, string> = {
  tcgplayer: "TCGplayer",
  ebay: "eBay",
  ...Object.fromEntries(SITE.stores.map((s) => [s.key, s.name])),
  ...Object.fromEntries((SITE.kits?.stores ?? []).map((s) => [s.key, s.name])),
};

// EU rows: one market, about 20 countries, and delivery depends on where the store is (UI pass 2026-12-16; Dex and MTG show it from
// their store lists). The data here carries no country, so it is read from the store's own country domain (.de, .nl, .it...) and
// left out for .com, .eu, .shop and the like: never a guess.
const EU_TLD: Record<string, string> = { at: "Austria", be: "Belgium", cy: "Cyprus", de: "Germany", dk: "Denmark", ee: "Estonia", es: "Spain", fi: "Finland", fr: "France", gr: "Greece", hr: "Croatia", ie: "Ireland", it: "Italy", lt: "Lithuania", lu: "Luxembourg", lv: "Latvia", mt: "Malta", nl: "Netherlands", pl: "Poland", pt: "Portugal", se: "Sweden", si: "Slovenia", sk: "Slovakia" };
function euCountry(o: Offer): { code: string; name: string } | null {
  if (o.source === "ebay" || o.source === "tcgplayer" || o.source === "amazon") return null;
  const tld = hostOf(o.url).split(".").pop() ?? "";
  const name = EU_TLD[tld];
  return name ? { code: tld.toUpperCase(), name } : null;
}
function FromTag({ c }: { c: { code: string; name: string } }) {
  return (
    <span className="ml-1.5 inline-block rounded border border-line px-1 align-middle text-[10px] font-semibold leading-4 tracking-wide text-muted" title={`Store in ${c.name}`}>
      <span aria-hidden="true">{c.code}</span>
      <span className="sr-only">Store in {c.name}</span>
    </span>
  );
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export function sourceName(o: Offer) {
  if (o.source === "ebay") return o.market === "US" ? "eBay" : `eBay ${o.market}`;
  return NAMES[o.source] ?? o.source;
}

/**
 * The pinned rows' classes. Until 2026-11-12 each drew an outline (eBay green, Amazon amber, the cheapest sky blue; owner, 2026-11-06
 * and 11-07). The owner then found "all the colored rows" too much and left the design to us (DECISIONS.md, "A calmer price table"):
 * the rows are plain rows again, in the same order with the same tags and links. The keys stay as hooks and draw nothing. Since
 * 2026-12-02 (mobile fixes; the 2026-11-14 "don't highlight the cheapest price" rule is reversed, Bill) the cheapest row by delivered
 * total, TCGplayer included (never eBay: an Ad row), carries a Best price badge (renderRow, .best-pill): no tint, no coloured outline.
 */
export const PIN_OUTLINE = {
  ebay: "",
  amazon: "",
  cheapest: "",
} as const;

/** Where the phone's sticky buy bar hides (components/CardBuy.tsx). */
export const PRICE_TABLE_ID = "price-comparison";

/** "Last known price · checked 5 hours ago" (owner, 2026-12-02): a stale TCGplayer row keeps its last price with its last-checked time, never a bare "In stock" and never struck through. Relative in the browser, like LiveAgo, because the page around it is cached for hours. */
export function StaleAge({ at }: { at: string | null | undefined }) {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => setText(ago(at)), [at]);
  if (!at) return <span className="block text-xs text-muted">Last known price</span>;
  return (
    <span className="block text-xs text-muted" title={new Date(at).toUTCString()} suppressHydrationWarning>
      Last known price · checked {text ?? new Date(at).toISOString().slice(0, 10)}
    </span>
  );
}

/** tg1's exposure (lib/xp.ts): a table with a TCGplayer row was drawn. */
function Tg1Seen() {
  useEffect(() => xpSeen("tg1"), []);
  return null;
}

/** f1's exposure (lib/xp.ts): a table with stores to fold was drawn. */
function F1Seen() {
  useEffect(() => xpSeen("f1"), []);
  return null;
}

export function PriceTable({ ebayQuery, tcgUrl, offers, fx, productId, page, compact = false, switchMarket = true, maxRows, amazon = null, tableId = PRICE_TABLE_ID, product, image = null, cartTitle, checked, shipTo }: { /** where each market's measured shipping was quoted to (lib/store-shipping.ts), for the "shipping to …" note */ shipTo?: Partial<Record<Market, string[]>>; /** store key → when its price was last read (lib/store-checked.ts), shown on its row (P0 2) */ checked?: Record<string, string>; /** this site's eBay row when the data holds no eBay listing: a tagged search for exactly this product (owner, 2026-11-14: no eBay API here, "but we obviously want to make eBay money") */ ebayQuery?: string; /** TCGplayer's own page for this product: a pinned "Check TCGplayer" row when the data holds no TCGplayer price (owner, 2026-11-14) */ tcgUrl?: string; /** the product's picture, for the cart list (components/cart) */ image?: string | null; offers: Offer[]; fx: Record<string, number>; productId: number; page: string; compact?: boolean; /** false hides the market switcher (the quick view shows the visitor's market only, owner 2026-12-06) */ switchMarket?: boolean;/** the quick view lists at most this many rows (owner, 2026-11-17: 10 stores), pinned paid rows first, then the cheapest; the full page lists all */ maxRows?: number; amazon?: Partial<Record<Market, string | AmazonCell>> | null; /** null in the quick view: the page's own table keeps the id the buy bar watches */ tableId?: string | null; /** the product's name: shows "Report a wrong price" under the table */ product?: string; /** the cart's line title where `product` is left out (the quick view) */ cartTitle?: string }) {
  const { market, setMarket } = useMarket();
  const [showOut, setShowOut] = useState(false);
  const { filter, setFilter, expanded, setExpanded } = useRowFilter();
  const anchor = useAnchor();
  const [f1Open, setF1Open] = useState(false);
  // eBay and TCGplayer lead the table, on the product page and in the quick view (owner, 2026-12-02: "always shown on top"; no
  // "Marketplaces" block below the stores). (lib/price-rows.ts `display`); the
  // cheapest row by delivered total, TCGplayer included (this site carries no
  // eBay prices), carries a Best price badge (renderRow; mobile fixes
  // 2026-12-02, DexCompare BUG-02). No wording about the order (owner,
  // 2026-10-30): the paid rows are simply first.
  // Amazon (a tagged search of the market's own Amazon, only where that store has
  // our tag: lib/affiliate.ts) comes third, right under the pinned eBay and
  // TCGplayer rows (owner, 2026-11-03: "the third row out of the three"), or
  // first when neither is shown: no price, never ranked, never the cheapest.
  // Both are drawn exactly like a store row, tagged "Ad" (owner, 2026-11-01:
  // "blend in and look exactly the same as the other price rows").
  // Since 2026-11-06 (owner: "eBay prices and Amazon prices should function exactly
  // like a normal store price row … add to cart … if it's in stock … it just sits on
  // the very top. And it has a different colored outline"): eBay is always the first
  // row with a green outline, Amazon the second with an amber one, and both carry the
  // store row's thumbs and cart button (lib/cart-list.ts: manual lines on their tagged
  // links). With no Amazon price there is no row (owner, 2026-11-12).
  // "Price + shipping" (default) or "Item price" (Reddit feedback, 2026-12-21; lib/ship-mode.ts). The paid rows stay pinned on top in
  // both: the mode only re-ranks the stores and TCGplayer under them.
  const mode = useShipMode();
  const { inStock, refs, outOfStock, stale, display, pinned, cheapest, cheapestBasis } = priceRows(offers, market, mode);
  const summary = priceSummary({ inStock }, market, mode);
  // A measured figure on any of this market's store rows: only then is the switch offered (with none, both orders are the same).
  const measured = offers.some((o) => o.market === market && o.shippingMeasuredAt);
  const unknownShip = (o: Offer) => o.shippingCents == null && !["ebay", "tcgplayer", "amazon"].includes(o.source);
  const rows = display;
  const cur = CURRENCY[market];
  const conv = (o: Offer) => (o.currency === cur ? null : Math.round((o.cents / (fx[o.currency] ?? 1)) * (fx[cur] ?? 1)));
  // DexCompare's conversion layout (its buy-click rate is the family's highest, ~44%): the market the prices are for is stated and
  // switchable right above the rows, every store row says "View deal" (owner, 2026-11-14: no row highlighted as the cheapest).
  const { available: storesIn, preorders: storesPre } = storeCounts(inStock);
  const picker = (
    <div className="pt-bar" data-market-bar>
      <span>
        Prices for {switchMarket ? <><Flag code={market} /> <b className="text-ink">{MARKET_LABEL[market]}</b></> : <RegionSelect place="quickview" />}
        {storesIn > 0 && <> · {storesIn} store{storesIn === 1 ? "" : "s"} in stock</>}
        {storesPre > 0 && <> · {storesPre} store{storesPre === 1 ? "" : "s"} taking pre-orders</>}
      </span>
      {measured && !compact && !maxRows && <ShipModeSwitch mode={mode} />}
      {!compact && switchMarket && <span className="pt-seg pt-markets" role="group" aria-label="Show prices for">
        {MARKETS.map((m) => (
          <button key={m} type="button" onClick={() => setMarket(m)} aria-pressed={m === market} className="pt-seg-btn">
            <Flag code={m} />{m}
          </button>
        ))}
      </span>}
      {summary && measured && <SummaryLine s={summary} cur={CURRENCY[market]} />}
    </div>
  );
  // eBay is always the second row, under TCGplayer (owner, 2027-01-02). With no eBay listing in the data it is a tagged search of the visitor's own eBay
  // (the US site where eBay has none for the market), labelled Ad, with no eBay price claimed (at most our labelled estimate, lib/estimate.ts). Where our own eBay pass found a listing (2026-12-09) the pinned eBay row is that listing instead.
  const ebayMarket = market === "UK" || market === "AU" || market === "CA" ? market : "US";
  // Every price row has an Add to cart (owner, 2026-11-17), even a search row with no price: the line opens the row's own tagged link
  // and says "See today's price" (priceCents 0), left out of the totals.
  const searchCart = (url: string, storeName: string) => ({ href: tagged(url, subId(market, `${page}_cart`, productId)), productUrl: url, storeName, title: product ?? cartTitle ?? "", detail: "Search results", priceCents: 0, currency: cur, image });
  const ebayCart = ebayQuery ? searchCart(ebaySearchUrl(ebayQuery, ebayMarket), ebayMarket === "US" ? "eBay" : `eBay ${ebayMarket}`) : null;
  const tcgCart = tcgUrl ? searchCart(tcgUrl, "TCGplayer") : null;
  // Our labelled estimate (lib/estimate.ts), only on the eBay search row, never eBay's own price.
  const est = estimateBelowLowest(inStock, cur);
  const ebaySearchRow = ebayQuery && !pinned.some((o) => o.source === "ebay") ? (
    <tr data-ebay-search-row className="border-t border-line">
      <td className="px-2 py-2.5 sm:px-3">
        <span className="pt-store">{ebayMarket === "US" ? "eBay" : `eBay ${ebayMarket}`}</span>
        <span className="ad-pill ml-2">Ad</span>
        <StoreVote url={ebaySearchUrl(ebayQuery, ebayMarket)} name={ebayMarket === "US" ? "eBay" : `eBay ${ebayMarket}`} className="ml-2 hidden text-muted sm:inline-flex" />
        {ebayCart && <span className="block sm:hidden"><CartAddButton {...ebayCart} inline className="text-xs" /></span>}
      </td>
      <td className="hidden px-3 py-2.5 text-xs text-muted sm:table-cell">New and sealed listings, cheapest first</td>
      {est ? (
        <td className="px-2 py-2.5 sm:px-3 text-right text-muted" data-estimate title={`Our estimate: 2.5% under the lowest of ${est.n} in-stock store price${est.n === 1 ? "" : "s"} here today. Not eBay's price; check theirs before you buy.`}>
          <span className="pt-est">≈ {money(est.cents, cur)}</span>
          <span className="block text-xs leading-tight">Estimate · not eBay&apos;s price</span>
        </td>
      ) : (
        <td className="px-2 py-2.5 sm:px-3 text-right text-xs text-muted">See prices</td>
      )}
      <td className="px-2 py-2.5 sm:px-3 text-right">
        <span className="inline-flex items-center justify-end gap-2">
          {ebayCart && <CartAddButton {...ebayCart} className="hidden text-muted sm:inline-flex" />}
          <a href={goHref({ url: ebaySearchUrl(ebayQuery, ebayMarket), source: "ebay", market }, productId, `${page}_pinned_search`, { pos: tcgUrl || pinned.some((o) => o.source === "tcgplayer") ? 2 : 1 })} rel="sponsored nofollow noopener" target="_blank" className="btn-buy min-h-11 px-2.5 py-1.5 text-center max-sm:max-w-[5.5rem] max-sm:leading-tight sm:whitespace-nowrap sm:px-3">
            {checkButtonLabel("ebay")} <span aria-hidden="true" className="hidden sm:inline">↗</span>
          </a>
        </span>
      </td>
    </tr>
  ) : null;
  // TCGplayer is always the first pinned row (owner, 2027-01-02): with no TCGplayer price in the data, a link to its own page for this product,
  // with no price claimed (owner, 2026-11-14: "Same for tcgplayer"). A stale TCGplayer row is pinned here with its last price.
  const tcgSearchRow = tcgUrl && !pinned.some((o) => o.source === "tcgplayer") ? (
    <tr data-tcg-search-row data-tcg-row className="border-t border-line">
      <td className="px-2 py-2.5 sm:px-3">
        <span className="pt-store">TCGplayer</span>
        <TcgSaleChip className="ml-2" />
        <StoreVote url={tcgUrl} name="TCGplayer" className="ml-2 hidden text-muted sm:inline-flex" />
        <span className="ad-pill ml-2">Ad</span>
        {tcgCart && <span className="block sm:hidden"><CartAddButton {...tcgCart} inline className="text-xs" /></span>}
      </td>
      <td className="hidden px-3 py-2.5 text-xs text-muted sm:table-cell">Sealed listings on TCGplayer</td>
      <td className="px-2 py-2.5 sm:px-3 text-right text-xs text-muted">See prices</td>
      <td className="px-2 py-2.5 sm:px-3 text-right">
        <span className="inline-flex items-center justify-end gap-2">
          {tcgCart && <CartAddButton {...tcgCart} className="hidden text-muted sm:inline-flex" />}
          <a href={goHref({ url: tcgUrl, source: "tcgplayer", market }, productId, `${page}_pinned_search`, { pos: 1 })} rel="sponsored nofollow noopener" target="_blank" className="btn-buy min-h-11 px-2.5 py-1.5 text-center max-sm:max-w-[5.5rem] max-sm:leading-tight sm:whitespace-nowrap sm:px-3">
            {checkButtonLabel("tcgplayer")} <span aria-hidden="true" className="hidden sm:inline">↗</span>
          </a>
        </span>
      </td>
    </tr>
  ) : null;
  // A string is the tagged search; a cell (lib/amazon-live.ts) is the item's own page, with this build's price while under 24 hours old.
  const amazonCell = amazon?.[market];
  const amazonUrl = typeof amazonCell === "string" ? amazonCell : amazonCell?.url;
  const amazonLive = typeof amazonCell === "object" ? amazonCell.live : undefined;
  const amazonCart = amazonUrl && amazonLive?.cents ? { href: tagged(amazonUrl, subId(market, `${page}_cart`, productId)), productUrl: amazonUrl, storeName: "Amazon", title: product ?? "", priceCents: amazonLive.cents, currency: amazonLive.currency ?? cur, image } : null;
  // Always the third row (owner, 2027-01-02): with no live Amazon price, a tagged search with no number ("Check on Amazon").
  const amazonRow = amazonUrl ? (
    <tr data-amazon-row className={`border-t border-line ${PIN_OUTLINE.amazon}`}>
      <td className="px-2 py-2.5 sm:px-3">
        <span className="pt-store">Amazon</span>
        <StoreVote url={amazonUrl} name="Amazon" className="ml-2 hidden text-muted sm:inline-flex" />
        {amazonCart && <span className="block sm:hidden"><CartAddButton {...amazonCart} inline className="text-xs" /></span>}
        <span className="ad-pill ml-2">Ad</span>
      </td>
      <td className="hidden px-3 py-2.5 text-xs text-muted sm:table-cell">{amazonLive ? "New, in stock on Amazon" : "New listings on Amazon"}</td>
      {amazonLive ? (
        <td className="pt-price px-2 py-2.5 sm:px-3 text-right"><AmazonPrice {...amazonLive} /></td>
      ) : (
        <td className="px-2 py-2.5 sm:px-3 text-right text-xs text-muted" data-amazon-search>See prices</td>
      )}
      <td className="px-2 py-2.5 sm:px-3 text-right">
        <span className="inline-flex items-center justify-end gap-2">
          {amazonCart && <CartAddButton {...amazonCart} className="hidden text-muted sm:inline-flex" />}
          <a href={goHref({ url: amazonUrl, source: "amazon", market }, productId, `${page}_pinned`)} rel="sponsored nofollow noopener" target="_blank" className="btn-buy min-h-11 px-2.5 py-1.5 text-center max-sm:max-w-[5.5rem] max-sm:leading-tight sm:whitespace-nowrap sm:px-3">
            {amazonLive ? DEAL_LABEL : checkButtonLabel("amazon")} <span aria-hidden="true" className="hidden sm:inline">↗</span>
          </a>
        </span>
      </td>
    </tr>
  ) : null;
  if (!rows.length)
    return (
      <div className="overflow-hidden rounded-xl border border-dashed border-line">
        {picker}
        {(ebaySearchRow || tcgSearchRow || amazonRow) && <table className="pt w-full text-sm"><tbody>{tcgSearchRow}{ebaySearchRow}{amazonRow}</tbody></table>}
        <p className="p-4 text-sm text-muted">No store listings in {MARKET_LABEL[market]} right now. Try another market above{ebaySearchRow || tcgSearchRow ? ", or check the links above" : ""}.</p>
        {product && <div className="px-4 pb-3"><ReportPrice product={product} region={market} buttonClassName="btn-ghost px-2.5 py-1.5 sm:px-3" /></div>}
      </div>
    );
  const live = [...inStock, ...refs, ...stale];
  // Out-of-stock rows show when asked, or when nothing is in stock at all.
  const unfold = showOut || live.length === 0;
  // Owner, 2027-01-02: TCGplayer first, then eBay, then Amazon (priced), all above the stores; the pinned rows keep that order.
  const byPrice = (list: Offer[]) => list;
  // Long price lists (owner, 2026-12-09; lib/row-filter.ts): on the full page, a table with FOLD_FROM or more store rows shows the
  // pinned paid rows untouched, then the tools bar and the cheapest TOP_STORES stores, then "Show all N". The tools' In stock chip
  // replaces the out-of-stock fold there. The quick view (maxRows) and the compact lists keep their own caps.
  const isStore = (o: Offer) => !pinned.includes(o) && !isPaidSource(o.source) && !o.stale;
  const storeRows = rows.filter(isStore);
  const tools = !compact && !maxRows && folds(storeRows.length);
  const filterable = storeRows.map((o) => ({ o, name: sourceName(o), host: hostOf(o.url), open: o.inStock, ship: o.shippingCents != null ? { max: o.shippingMaxCents ?? o.shippingCents } : null, cents: o.cents, currency: o.currency, price: money(o.cents, o.currency) }));
  const view = tools ? applyFilter(filterable, filter, expanded) : null;
  const keep = view ? new Set(view.shown.map((r) => r.o)) : null;
  const uncapped = byPrice(keep ? rows.filter((o) => !isStore(o) ? live.includes(o) : keep.has(o)) : compact ? rows.slice(0, 6) : unfold ? rows : rows.filter((o) => live.includes(o)));
  const shown = maxRows ? uncapped.slice(0, maxRows) : uncapped;
  const moreRows = maxRows ? uncapped.length - shown.length + (compact || unfold ? 0 : outOfStock.length) : 0;
  const folded = compact || maxRows || tools ? 0 : unfold ? 0 : outOfStock.length;
  // The tools bar sits under the last pinned row (and Amazon's, which follows it).
  const headCount = shown.reduce((n, o, i) => (i === n && !isStore(o) ? n + 1 : n), 0);
  const range = view ? openRange(inStock.filter((o) => o.source !== "ebay" && o.source !== "amazon" && o.cents > 0).map((o) => ({ open: true, cents: o.cents, price: money(o.cents, o.currency) }))) : null;
  // Click log context (DECISIONS.md, 2026-11-17): a row's position in the table, and its item-price gap to the cheapest in-stock store in its own currency.
  const rowsAbove = [tcgSearchRow, pinned.some((o) => o.source === "tcgplayer") ? null : ebaySearchRow, amazonRow && !shown.some((o) => pinned.includes(o)) ? amazonRow : null].filter(Boolean).length;
  const storeCents = (cur2: string) => shown.filter((x) => x.inStock && x.currency === cur2 && !isPaidSource(x.source) && x.cents > 0).map((x) => x.cents);
  const gapOf = (o: Offer): number | null => {
    const c = storeCents(o.currency);
    return o.inStock && o.cents > 0 && c.length ? ((o.cents - Math.min(...c)) / Math.min(...c)) * 100 : null;
  };
  // Amazon is the row right under the last pinned row (TCGplayer, then eBay), first when there is none.
  const amazonAfter = shown.reduce((at, o, i) => (pinned.includes(o) ? i : at), -1);
  // f1 (lib/xp.ts, owner 2026-12-17): the paid rows and the first store always show; in the fold arm the other stores, the tools bar
  // and "Show all" wait behind "Compare N more stores" (globals.css hides `.f1-rest` under <html data-xp-f1="fold">).
  const f1Lead = compact ? -1 : shown.findIndex(isStore);
  const f1Foldable = f1Lead >= 0 && shown.some((o, i) => i > f1Lead && isStore(o));
  const f1Others = Math.max(0, storeRows.filter((o) => o.inStock).length - 1);
  const f1Rest = (on: boolean) => (on ? { className: "f1-rest", "data-open": f1Open || undefined } : {});
  const f1MoreRow = f1Foldable && !f1Open ? (
    <tr className="f1-more">
      <td colSpan={4} className="px-2 py-2 sm:px-3">
        <F1Seen />
        <button
          type="button"
          aria-expanded={false}
          className="btn-ghost min-h-11 w-full justify-center text-sm font-semibold"
          onClick={() => {
            setF1Open(true);
            track("f1", { k: "open" });
          }}
        >
          {f1Others > 0 ? `Compare ${f1Others} more in-stock ${f1Others === 1 ? "store" : "stores"}` : "Show more stores"} ▾
        </button>
      </td>
    </tr>
  ) : null;
  const renderRow = (o: Offer, i: number, at: number, below: boolean) => {
            // eBay's link row sits between a priced TCGplayer row and everything after it.
            const pos = at + (ebaySearchRow && i > 0 && shown.slice(0, i).some((x) => x.source === "tcgplayer" && pinned.includes(x)) ? 1 : 0);
            const c = conv(o);
            // Delivered total (item + postage) when the postage is known: the
            // main price on the row (mobile fixes 2026-12-02, DexCompare BUG-05).
            const total = deliveredTotalOf(o);
            return (
              <Fragment key={i}>
                <tr data-open={f1Open || undefined} data-tcg-row={o.source === "tcgplayer" || undefined} className={`border-t border-line ${o.inStock || o.stale ? "" : "opacity-60"} ${o.source === "ebay" && pinned.includes(o) ? PIN_OUTLINE.ebay : ""}${i > f1Lead && f1Lead >= 0 && isStore(o) ? " f1-rest" : ""}`}>
                  <td className="px-2 py-2.5 sm:px-3">
                    <span className="pt-store">{sourceName(o)}</span>
                    {o.market === "EU" && euCountry(o) && <FromTag c={euCountry(o)!} />}
                    {/* The cheapest row by delivered total, TCGplayer included, gets the big Best price badge (BUG-02). */}
                    {/* Never a delivered claim for a row whose shipping is unknown (Reddit feedback, 2026-12-21): "Lowest price" then. */}
                    {o === cheapest && <span className="best-pill ml-2">{cheapestBasis === "delivered" || !measured ? "Best price" : "Lowest price"}</span>}
                    {o.source === "tcgplayer" ? <TcgSaleChip className="ml-2" /> : null}
                    {o.stale ? <StaleAge at={o.checkedAt} /> : null}
                    <StoreVote url={o.url} name={sourceName(o)} className="ml-2 hidden text-muted sm:inline-flex" />
                    {/* Phones: when the price was last read, not a bare "In stock" (BUG-08). */}
                    {o.inStock && !o.stale && o.preorder && <span className="block text-xs text-pre sm:hidden">Pre-order{checked?.[o.source] && <> · Checked <LiveAgo iso={checked[o.source]} initial={ago(checked[o.source])} /></>}</span>}
                    {o.inStock && !o.stale && !o.preorder && checked?.[o.source] && <span className="block text-xs text-muted sm:hidden">In stock · <LiveAgo iso={checked[o.source]} initial={ago(checked[o.source])} /></span>}
                    {/* Phones: the cart list's add button as a line under the store, where the row has no width to spare. */}
                    {o.inStock && (
                      <span className="block sm:hidden"><CartAddButton href={tagged(o.url, subId(o.market, `${page}_cart`, productId), { checkout: true })} productUrl={o.url} storeName={sourceName(o)} title={product ?? cartTitle ?? o.title} detail={o.printing && o.printing !== "Normal" ? o.printing : null} priceCents={o.cents} currency={o.currency} image={image} inline className="text-xs" /></span>
                    )}
                    {/* eBay and TCGplayer rows are affiliate links: the small Ad tag, as the rules say (6 Dec 2026). */}
                    {(o.source === "ebay" || o.source === "tcgplayer") && <span className="ad-pill ml-2">Ad</span>}
                  </td>
                  <td className="hidden px-3 py-2.5 text-xs text-muted sm:table-cell">
                    {o.printing && o.printing !== "Normal" && <span className="tag mr-1">{o.printing}</span>}
                    {o.preorder && <span className="tag mr-1 border-pre text-pre">Pre-order</span>}
                    {o.stale && <span className="tag mr-1">Stale price</span>}
                    {!o.inStock && !o.stale && <span className="tag mr-1">Out of stock</span>}
                    {o.source === "tcgplayer" && <span>Lowest listing</span>}
                    {!o.stale && checked?.[o.source] && <span className="mr-1 whitespace-nowrap">Checked <LiveAgo iso={checked[o.source]} initial={ago(checked[o.source])} /></span>}
                    <ShipText o={o} market={market} shipTo={shipTo} />
                    {measured && o.inStock && unknownShip(o) && <span title="This store's checkout has not been measured: its shipping is added there. It ranks after the stores whose delivered total is known.">Shipping unknown</span>}
                  </td>
                  <td className="pt-price px-2 py-2.5 sm:px-3 text-right">
                    {total != null && (o.shippingCents ?? 0) > 0 && mode === "total" ? (
                      <>
                        {shipRange(o) ? <span className="text-xs font-normal text-muted">from </span> : null}
                        {money(total, o.currency)}
                        <span className="block text-xs font-normal text-muted">item {money(o.cents, o.currency)}</span>
                      </>
                    ) : (
                      <>
                        {mode === "total" && shipRange(o) ? <span className="text-xs font-normal text-muted">from </span> : null}
                        {money(o.cents, o.currency)}
                        {total != null && (o.shippingCents ?? 0) > 0 && <span className="block text-xs font-normal text-muted">{shipRange(o) ? "from " : "≈ "}{money(total, o.currency)} total</span>}
                      </>
                    )}
                    {o.shippingMaxCents === 0 && <span className="block text-xs font-normal text-muted sm:hidden">free shipping</span>}
                    {/* Phones have no Details column: the measured shipping itself, so a "from" total says what it adds. */}
                    {o.shippingMeasuredAt && (o.shippingMaxCents ?? 0) > 0 && (
                      <span className="block text-xs font-normal text-muted sm:hidden">
                        ship {o.shippingCents === o.shippingMaxCents ? money(o.shippingMaxCents!, o.currency) : `${o.shippingCents ? money(o.shippingCents, o.currency) : "free"}–${money(o.shippingMaxCents!, o.currency)}`}
                      </span>
                    )}
                    {measured && o.inStock && unknownShip(o) && <span className="block text-xs font-normal text-muted sm:hidden">+ shipping (unknown)</span>}
                    {c != null && <span className="block text-xs font-normal text-muted">{o.source === "tcgplayer" ? "" : "≈ "}{money(c, cur)}</span>}
                  </td>
                  <td className="px-2 py-2.5 sm:px-3 text-right">
                    {/* The cart list (components/cart, owner 2026-11-06): an in-stock store row, beside its button. */}
                    <span className="inline-flex items-center justify-end gap-2">
                    {o.inStock && (
                      <CartAddButton href={tagged(o.url, subId(o.market, `${page}_cart`, productId), { checkout: true })} productUrl={o.url} storeName={sourceName(o)} title={product ?? cartTitle ?? o.title} detail={o.printing && o.printing !== "Normal" ? o.printing : null} priceCents={o.cents} currency={o.currency} image={image} className="hidden text-muted sm:inline-flex" />
                    )}
                    <a href={goHref(o, productId, pinned.includes(o) ? `${page}_pinned` : page, { pos, gapPct: gapOf(o) })} rel="sponsored nofollow noopener" target="_blank" className={`${buyButtonClass(o.source)} min-h-11 whitespace-nowrap px-2.5 py-1.5 sm:px-3 ${o.inStock || o.stale ? "" : "opacity-80"}`}>
                      {o.stale && isPartnerRow(o.source) ? checkButtonLabel(o.source) : DEAL_LABEL} <span aria-hidden="true" className="hidden sm:inline">↗</span>
                    </a>
                    </span>
                  </td>
                </tr>
                {!below && o.source === "tcgplayer" && pinned.includes(o) && ebaySearchRow}
                {!below && i === amazonAfter && amazonRow}
                {i === f1Lead && f1MoreRow}
              </Fragment>
            );
  };
  // A store's paid Store spotlight (SITE.storeSpotlight): under the full product page's table, never in it, never in the quick view and
  // never under a compact table (the pre-order list draws one per product: one box per page, one click counter);
  // only for the visitor's market, where that store has this in stock. It never changes the rows' order.
  const spotlight =
    SITE.storeSpotlight && tableId !== null && !compact ? (
      <StoreSpotlight site={SITE.key} market={market} rows={offers.filter((o) => o.market === market && !["ebay", "tcgplayer", "amazon"].includes(o.source) && !o.stale).map((o) => ({ url: o.url, inStock: o.inStock }))} />
    ) : null;
  return (
    <>
      {(tcgSearchRow || shown.some((o) => o.source === "tcgplayer")) && <Tg1Seen />}
    <div id={tableId ?? undefined} className="card overflow-hidden">
      {picker}
      <table data-store-prices="" className="pt w-full text-sm">
        <thead className="pt-head">
          <tr>
            <th className="px-2 py-2 sm:px-3">Store</th>
            <th className="hidden px-3 py-2 sm:table-cell">Details</th>
            <th className="px-2 py-2 text-right sm:px-3">Price</th>
            <th className="px-2 py-2 sm:px-3"><span className="sr-only">Buy</span></th>
          </tr>
        </thead>
        <tbody>
            <>
              {/* TCGplayer, then eBay (owner, 2027-01-02): a link row stands in where a shop has no price, in the same place its priced row would have. */}
              {tcgSearchRow}
              {pinned.some((o) => o.source === "tcgplayer") ? null : ebaySearchRow}
              {amazonAfter < 0 && amazonRow}
              {shown.slice(0, view ? headCount : shown.length).map((o, i) => renderRow(o, i, i + 1 + rowsAbove + (amazonAfter >= 0 && i > amazonAfter && amazonRow ? 1 : 0), false))}
              {view && (
                <tr {...f1Rest(f1Foldable)}>
                  <td colSpan={4} className="p-0" ref={anchor}>
                    <RowTools filter={filter} setFilter={setFilter} view={view} total={storeRows.length} preorder={storesPre > 0} range={range} />
                  </td>
                </tr>
              )}
              {view && shown.slice(headCount).map((o, j) => renderRow(o, headCount + j, headCount + j + 1 + rowsAbove + (amazonAfter >= 0 && headCount + j > amazonAfter && amazonRow ? 1 : 0), false))}
            </>
        </tbody>
      </table>
      {view && <div className={`border-t border-line${f1Foldable ? " f1-rest" : ""}`} data-open={f1Open || undefined}><RowFold view={view} filter={filter} setFilter={setFilter} expanded={expanded} setExpanded={setExpanded} preorder={storesPre > 0} anchor={anchor} /></div>}
      {measured && <ShipNote market={market} shipTo={shipTo} offers={offers} />}
      {amazonLive && <p className="border-t border-ink-800 px-3 py-2 text-xs text-muted">* Amazon price: {AMAZON_PRICE_DISCLAIMER}</p>}
      {moreRows > 0 && <p className="border-t border-line px-3 py-2 text-xs text-muted">{moreRows} more listing{moreRows === 1 ? "" : "s"} on the full page</p>}
      {folded > 0 && (
        <button type="button" onClick={() => setShowOut(true)} className="w-full border-t border-line px-3 py-2.5 text-left text-sm text-muted hover:bg-raised hover:text-ink">
          Show {folded} out-of-stock listing{folded === 1 ? "" : "s"} ↓
        </button>
      )}
      {product && !compact && (
        <div className="border-t border-line px-3 pb-3 text-muted">
          <ReportPrice product={product} region={market} buttonClassName="btn-ghost px-2.5 py-1.5 sm:px-3" stores={rows.filter((o) => o.source !== "ebay" && o.source !== "tcgplayer").map((o) => ({ name: sourceName(o), price: money(o.cents, o.currency) }))} />
        </div>
      )}
    </div>
    {spotlight}
    </>
  );
}

const shipRange = (o: Offer) => o.shippingMaxCents != null && o.shippingMaxCents !== o.shippingCents;
const listOf = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

/** A row's shipping, as words: the store's measured figure for one item at this price, or an eBay listing's stated postage. */
function ShipText({ o, market, shipTo }: { o: Offer; market: Market; shipTo?: Partial<Record<Market, string[]>> }) {
  if (o.shippingCents == null) return null;
  const max = o.shippingMaxCents ?? o.shippingCents;
  const text =
    max === 0 ? "Free shipping" : o.shippingCents === max ? `+${money(max, o.currency)} shipping` : o.shippingCents === 0 ? `Free–${money(max, o.currency)} shipping` : `+${money(o.shippingCents, o.currency)}–${money(max, o.currency)} shipping`;
  const where = shipTo?.[market]?.length ? listOf(shipTo[market]!) : MARKET_LABEL[market];
  const title = o.shippingMeasuredAt
    ? `One item at this price, measured at the store's own checkout to ${where} on ${o.shippingMeasuredAt}${o.shippingFreeAtCents != null ? `; free from ${money(o.shippingFreeAtCents, o.currency)}` : ""}. Before tax; the store's checkout is final.`
    : "Postage the listing states.";
  return (
    <span className="mr-1" title={title}>
      {text}
      {o.shippingFreeAtCents != null && max > 0 && <span className="hidden lg:inline"> · free at {money(o.shippingFreeAtCents, o.currency)}</span>}
    </span>
  );
}

/** "Price + shipping" / "Item price": how the stores under the pinned rows rank. */
function ShipModeSwitch({ mode }: { mode: "price" | "total" }) {
  const opt = (m: "price" | "total", label: string) => (
    <button
      type="button"
      aria-pressed={mode === m}
      onClick={() => {
        if (mode === m) return;
        setShipMode(m);
        track("ship_mode", { m });
      }}
      className="pt-seg-btn"
    >
      {label}
    </button>
  );
  return (
    <span className="pt-seg" role="group" aria-label="Rank stores by">
      <span className="sr-only">Rank stores by</span>
      {opt("total", "Price + shipping")}
      {opt("price", "Item price")}
    </span>
  );
}

/** "Lowest delivered $X · median $Y across N stores · M with shipping unknown": the low and the median on ONE basis. */
function SummaryLine({ s, cur }: { s: PriceSummary; cur: string }) {
  const basis = s.basis === "delivered" ? "delivered" : "item price";
  return (
    <p className="pt-sum" data-price-summary={s.basis}>
      Lowest {basis} <b className="text-ink tabular-nums">{money(s.lowest, cur)}</b>
      {s.median != null && (
        <>
          {" "}· median <span className="tabular-nums">{money(s.median, cur)}</span> across {s.count} stores
        </>
      )}
      {s.pctUnderMedian != null && s.pctUnderMedian > 0 && <> · lowest is {s.pctUnderMedian}% under the median</>}
      {s.unknown > 0 && <> · {s.unknown} more {s.unknown === 1 ? "store" : "stores"} with shipping unknown, not counted</>}
    </p>
  );
}

/** Under the table: where the shipping figures come from, to where, and what they leave out. */
function ShipNote({ market, shipTo, offers }: { market: Market; shipTo?: Partial<Record<Market, string[]>>; offers: Offer[] }) {
  const days = offers.filter((o) => o.market === market && o.shippingMeasuredAt).map((o) => o.shippingMeasuredAt!).sort();
  const where = shipTo?.[market]?.length ? listOf(shipTo[market]!) : `addresses in ${MARKET_LABEL[market]}`;
  return (
    <p className="border-t border-line px-3 py-2 text-xs text-muted">
      Shipping is each store&apos;s own checkout quote for one item at that price, sent to {where}
      {days.length ? ` (measured ${days[0] === days[days.length - 1] ? days[0] : `${days[0]} to ${days[days.length - 1]}`})` : ""}. Totals are before tax and
      duties, and the store&apos;s checkout is final. A range means the cost depends on where you are; &quot;from&quot; totals use the
      cheapest address. Stores whose shipping is unknown rank after every known total and are left out of the delivered low and median.
    </p>
  );
}

/** The cheapest in-stock price for the visitor's market, by delivered total, for tiles. */
export function LocalPrice({ offers, fallbackUsd }: { offers: Offer[]; fallbackUsd: number | null }) {
  const { market } = useMarket();
  const o = priceRows(offers, market).cheapest;
  if (o) return <span>{money(deliveredTotalOf(o) ?? o.cents, o.currency)}</span>;
  return <span>{money(fallbackUsd, "USD")}</span>;
}
