"use client";
// The quick view (owner, 2026-10-30: "I really like the kaeyoung quick view pop
// ups", ported from K Young). A click on any product tile (a[data-qv]) opens
// this panel at once with what the tile already knows (art, name, set), then
// fills in every price from /api/quick/<slug> (CDN-cached six hours) through the
// card page's own PriceTable, so the rows, their order and the market picker are
// the page's. The tile stays a real link: crawlers, new tabs and modified clicks
// go to the card page, whose server HTML keeps every price.
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "@/components/Link";
import type { Market, Offer } from "@/lib/site-types";
import { PriceTable, sourceName } from "./PriceTable";
import type { Series } from "@/lib/series";
import { QuickEbayAds, QuickTcgAds } from "./CardAds";
import { useMarket } from "./ClientPrefs";
import { deliveredTotalOf, priceRows } from "@/lib/price-rows";
import { useShipMode } from "@/lib/ship-mode";
import { money } from "@/lib/format";
import { SITE } from "@/site.config";
import type { CardAds } from "@/lib/card-ads";
import { ShareButton } from "./ShareButton";
import { AmazonAccessories } from "./AmazonAccessories";
import { closeQuickViewUrl, onQuickViewHistory, openQuickViewUrl } from "@/lib/quick-view-url";
import { visitStep } from "@/lib/visit-signals";

interface Head {
  slug: string;
  name: string;
  sub: string;
  img: string | null;
}
interface Data {
  id: number;
  offers: Offer[];
  /** where measured shipping was quoted to (absent in a response the CDN kept from before) */
  shipTo?: Partial<Record<Market, string[]>>;
  fx: Record<string, number>;
  /** The daily price series; absent in a response the CDN kept from before. */
  history?: Series;
  /** The cheapest store price per market, and the data's last day (absent in an older cached response). */
  lows?: Record<string, Series>;
  through?: number;
  /** Days of store prices recorded per market: which Premium ranges exist (lib/history-access.ts). */
  recorded?: Record<string, number>;
  amazon: Partial<Record<Market, string>> | null;
  /** the pinned eBay search and TCGplayer link rows (owner, 2026-11-14) */
  ebayQuery?: string | null;
  tcgUrl?: string | null;
  name: string;
  sub: string;
  img: string | null;
  ads?: CardAds;
  adSearch?: { ebayQuery: string; tcgplayerUrl: string };
  /** a single card: the TCGplayer figures are market prices, not listings (lib/singles/quick.ts) */
  marketPrice?: boolean;
}

// Every link to a card or sealed page opens it (owner, 2026-10-31: "whenever I
// click on any item … a quick view open like K Young"): a tile's data-qv
// attributes when it has them, else the slug read from the href
// (/card/<slug>), with the link's own picture and text until /api/quick brings
// the product's own. Links in the quick view, and on the product's own page,
// navigate as usual.
const PRODUCT_PATH = /^\/card\/([^/?#]+)\/?$/;
// A single card's page (/singles/<game>/<set>/<card>) opens the same panel; its key is "s~<game>~<set>~<card>" (lib/singles/model.ts).
const SINGLE_PATH = /^\/singles\/([a-z0-9-]+)\/([a-z0-9-]+)\/([a-z0-9-]+)\/?$/;
/** The full page a quick view key stands for. */
export const qvHref = (slug: string) => {
  const m = /^s~([a-z0-9-]+)~([a-z0-9-]+)~([a-z0-9-]+)$/.exec(slug);
  return m ? `/singles/${m[1]}/${m[2]}/${m[3]}` : `/card/${slug}`;
};
function headOf(e: Event): Head | null {
  const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
  if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download") || a.closest("[role=dialog]")) return null;
  if (a.dataset.qv) return { slug: a.dataset.qv, name: a.dataset.qvName || "", sub: a.dataset.qvSub || "", img: a.dataset.qvImg || null };
  const href = a.getAttribute("href")!;
  const m = PRODUCT_PATH.exec(href);
  const sm = m ? null : SINGLE_PATH.exec(href);
  if ((!m && !sm) || window.location.pathname.replace(/\/$/, "") === href.replace(/\/$/, "")) return null;
  const img = a.querySelector("img");
  const text = (a.textContent || "").replace(/\s+/g, " ").trim();
  return { slug: sm ? `s~${sm[1]}~${sm[2]}~${sm[3]}` : decodeURIComponent(m![1]), name: img?.alt || (text.length <= 140 ? text : ""), sub: "", img: img?.currentSrc || img?.src || null };
}

// The chart's code comes with the first quick view's prices, not with the page, and before the panel fills, so nothing jumps.
let Chart: (typeof import("./PriceHistory"))["PriceHistory"] | null = null;
const loadChart = () => (Chart ? Promise.resolve() : import("./PriceHistory").then((m) => void (Chart = m.PriceHistory)).catch(() => {}));

const cache = new Map<string, Promise<Data | null>>();
function load(slug: string): Promise<Data | null> {
  let p = cache.get(slug);
  if (!p) {
    const chart = loadChart();
    p = fetch(`/api/quick/${encodeURIComponent(slug)}`)
      .then((r) => (r.ok ? (r.json() as Promise<Data>) : null))
      .then((d) => chart.then(() => d))
      .catch(() => null);
    p.then((d) => d || cache.delete(slug));
    cache.set(slug, p);
  }
  return p;
}

export function QuickView() {
  const [head, setHead] = useState<Head | null>(null);
  const [data, setData] = useState<Data | null | "loading">(null);

  // The tab's title and description follow the product while its quick view is open (Fiverr review F8, 2026-11-17: the tab kept the list's
  // title); both go back on close. Only the browser's document is touched, never the server's HTML.
  const titleName = head?.name || "";
  useEffect(() => {
    if (!head || !titleName) return;
    const prevTitle = document.title;
    const suffix = prevTitle.includes(" | ") ? prevTitle.slice(prevTitle.lastIndexOf(" | ")) : "";
    const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    const prevDesc = meta?.content;
    document.title = `${titleName} prices${suffix}`;
    if (meta) meta.content = `Compare every store's price for ${titleName}, cheapest first.`;
    return () => {
      document.title = prevTitle;
      if (meta && prevDesc != null) meta.content = prevDesc;
    };
  }, [head, titleName]);
  const closeRef = useRef<HTMLButtonElement>(null);
  // Closing steps back to the list's own URL (lib/quick-view-url.ts); the details link only hides it, and lands on the URL already shown.
  const close = useCallback(() => {
    setHead(null);
    closeQuickViewUrl();
  }, []);
  const hide = useCallback(() => setHead(null), []);

  useEffect(() => {
    // Capture phase on the document: runs before Next's Link, which then sees
    // the click already handled and does not navigate.
    function onClick(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const h = headOf(e);
      if (!h) return;
      e.preventDefault();
      show(h);
      // The product's own link in the address bar while it is open (owner, 2026-11-03), so it can be copied, shared or bookmarked.
      openQuickViewUrl(qvHref(h.slug), h);
      visitStep("qv");
    }
    function show(h: Head | null) {
      setHead(h);
      if (!h) return;
      setData("loading");
      load(h.slug).then((d) => setData((cur) => (cur === "loading" ? d : cur)));
    }
    // Back closes the pop-up, Forward reopens it.
    const offHistory = onQuickViewHistory<Head>(show);
    // Warm the response when a mouse rests on a tile, so most opens are instant.
    function onOver(e: PointerEvent) {
      const h = e.pointerType === "mouse" ? headOf(e) : null;
      if (h) load(h.slug);
    }
    document.addEventListener("click", onClick, true);
    document.addEventListener("pointerover", onOver, { passive: true });
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("pointerover", onOver);
      offHistory();
    };
  }, []);

  useEffect(() => {
    if (!head) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [head, close]);

  if (!head) return null;
  const href = qvHref(head.slug);
  const got = data && data !== "loading" ? data : null;
  const name = got?.name || head.name;
  const sub = got?.sub || head.sub;
  const img = head.img || got?.img || null;
  const product = got && { id: got.id, name, img: got.img ?? img, offers: got.offers };
  const loading = data === "loading";
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={name}>
      <button type="button" aria-label="Close" tabIndex={-1} className="qv-backdrop absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={close} />
      <div className="qv-panel relative flex max-h-[calc(100%-1.5rem)] w-full max-w-5xl flex-col overflow-hidden rounded-t-2xl border border-line bg-surface shadow-lift sm:max-h-[92vh] sm:rounded-2xl">
        <button ref={closeRef} type="button" onClick={close} aria-label="Close" className="absolute right-2 top-2 z-20 grid h-11 w-11 place-items-center rounded-full bg-surface/90 text-muted hover:bg-raised hover:text-ink">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
        {/* The order is the owner's sketch (2026-12-28). A computer: the photo, the name, the cheapest price and TCGplayer's listings on
            the left; eBay's live listings, the price history, then the price rows on the right. Below lg both columns are one list
            (`contents`) in the `order` given: name, eBay, TCGplayer, history, rows. There the name stays put while the rest scrolls. */}
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:grid lg:grid-cols-[300px_minmax(0,1fr)]">
          <div className="contents lg:block lg:border-r lg:border-line">
            <div className="sticky top-0 z-10 flex shrink-0 gap-3 border-b border-line bg-surface p-3 pr-14 lg:static lg:block lg:border-0 lg:p-5 lg:pb-4">
              <div className="plate relative h-20 w-20 shrink-0 lg:mx-auto lg:h-auto lg:w-full lg:max-w-[min(100%,26vh)] lg:pb-[min(100%,26vh)]">
                {img ? <img src={img} alt="" className="absolute inset-0 h-full w-full object-contain p-1.5 mix-blend-multiply lg:p-3" /> : !loading && <span className="absolute inset-0 grid place-items-center p-2 text-center text-xs text-[#5c606c]">No image yet</span>}
              </div>
              <div className="min-w-0 flex-1 lg:mt-3">
                <h2 className="text-base font-bold leading-snug text-fg sm:text-lg">{name || <span className="qv-shimmer inline-block h-5 w-48 rounded" />}</h2>
                {sub && <p className="mt-0.5 truncate text-xs text-muted lg:whitespace-normal lg:text-sm">{sub}</p>}
                {got ? <CheapestLine offers={got.offers} /> : loading && <span className="qv-shimmer mt-1.5 block h-5 w-36 rounded" aria-hidden="true" />}
                {name && <ShareButton path={href} name={name} medium="card" offers={got?.offers} compact className="max-lg:!absolute max-lg:right-2 max-lg:top-[3.375rem] lg:mt-2" />}
              </div>
            </div>
            {product && <QuickTcgAds product={product} ads={got.ads} search={got.adSearch?.tcgplayerUrl} marketPrice={got.marketPrice} className="order-2 shrink-0 px-3 pb-3 sm:px-5 lg:pb-5" />}
            {loading && <div className="qv-shimmer order-2 mx-3 mb-3 h-24 shrink-0 rounded-lg sm:mx-5 lg:h-72" aria-hidden="true" />}
          </div>
          <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-4 lg:p-5">
            {product && <QuickEbayAds product={product} ads={got.ads} query={got.ebayQuery ?? got.adSearch?.ebayQuery} className="order-1 shrink-0 px-3 py-3 sm:px-5 lg:p-0" />}
            {loading && <div className="qv-shimmer order-1 mx-3 my-3 h-48 shrink-0 rounded-lg sm:mx-5 lg:m-0" aria-hidden="true" />}
            {loading && <div className="qv-shimmer order-3 mx-3 mb-3 h-44 shrink-0 rounded-lg sm:mx-5 lg:m-0 lg:h-56" aria-hidden="true" />}
            {got && Chart && got.through != null && (
              <div className="order-3 shrink-0 px-3 pb-3 empty:hidden sm:px-5 lg:p-0">
                <Chart tcg={got.history} lows={got.lows} fx={got.fx} through={got.through} recorded={got.recorded} src={`/api/price-history/${encodeURIComponent(head.slug)}`} compact />
              </div>
            )}
            <div className="order-4 min-w-0 shrink-0 px-3 pb-4 sm:px-5 lg:p-0">
              {loading ? (
                <Skeleton />
              ) : data ? (
                <>
                  <PriceTable switchMarket={false} ebayQuery={data.ebayQuery ?? undefined} tcgUrl={data.tcgUrl ?? undefined} offers={data.offers} shipTo={data.shipTo} fx={data.fx} productId={data.id} page="quickview" maxRows={10} amazon={data.amazon} tableId={null} image={data.img} cartTitle={data.name} />
                  <p className="mt-2 text-xs text-muted">Links marked Ad are affiliate links: {SITE.name} may earn a commission from eBay and TCGplayer purchases, at no cost to you.</p>
                  {/* Card-care picks on Amazon (owner, 2026-12-16: "more amazon links on ... our other sites"): under the rows, from
                      amazon-accessory-qv. */}
                  <AmazonAccessories productId={data.id} className="mt-4" />
                </>
              ) : (
                <p className="rounded-xl border border-line p-4 text-sm text-muted">Prices did not load. The full page has every price.</p>
              )}
            </div>
          </div>
        </div>
        <div className="border-t border-line p-2 sm:p-3 sm:px-5">
          <Link href={href} onClick={hide} data-qv-full-page className="btn-primary flex min-h-11 w-full justify-center px-5 py-2 text-sm sm:min-h-14 sm:py-3.5 sm:text-base">
            See full page: price history and details <span aria-hidden>→</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

/** The cheapest price beside the name: the row the table below crowns (lib/price-rows.ts), at the figure that row shows. */
function CheapestLine({ offers }: { offers: Offer[] }) {
  const { market } = useMarket();
  const mode = useShipMode();
  const o = priceRows(offers, market, mode).cheapest;
  if (!o) return null;
  const total = mode === "total" ? deliveredTotalOf(o) : null;
  const ship = total != null && total > o.cents;
  const range = total != null && o.shippingMaxCents != null && o.shippingMaxCents !== o.shippingCents;
  return (
    <p className="mt-1 flex flex-wrap items-baseline gap-x-1.5 text-sm">
      <span className="text-xs text-muted">Cheapest price</span>
      <b className="whitespace-nowrap text-lg font-bold leading-6 tabular text-ink">{range && <span className="text-xs font-normal text-muted">from </span>}{money(total ?? o.cents, o.currency)}</b>
      <span className="font-semibold">{sourceName(o)}</span>
      {ship && <span className="text-xs text-muted">with shipping</span>}
    </p>
  );
}

function Skeleton() {
  return (
    <div className="divide-y divide-line overflow-hidden rounded-xl border border-line" aria-label="Loading prices" aria-busy="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="flex items-center gap-3 px-4 py-4">
          <div className="flex-1 space-y-1.5">
            <div className="qv-shimmer h-3.5 w-1/3 rounded" />
            <div className="qv-shimmer h-2.5 w-1/4 rounded" />
          </div>
          <div className="qv-shimmer h-11 w-24 rounded-lg" />
        </div>
      ))}
    </div>
  );
}
