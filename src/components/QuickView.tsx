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
import { PriceTable } from "./PriceTable";
import type { Series } from "@/lib/series";
import { CompactCardAds } from "./CardAds";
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
  amazon: Partial<Record<Market, string>> | null;
  /** the pinned eBay search and TCGplayer link rows (owner, 2026-11-14) */
  ebayQuery?: string | null;
  tcgUrl?: string | null;
  name: string;
  sub: string;
  img: string | null;
  ads?: CardAds;
  adSearch?: { ebayQuery: string; tcgplayerUrl: string };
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

const cache = new Map<string, Promise<Data | null>>();
function load(slug: string): Promise<Data | null> {
  let p = cache.get(slug);
  if (!p) {
    p = fetch(`/api/quick/${encodeURIComponent(slug)}`)
      .then((r) => (r.ok ? (r.json() as Promise<Data>) : null))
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
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={name}>
      <button type="button" aria-label="Close" tabIndex={-1} className="qv-backdrop absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={close} />
      <div className="qv-panel relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl border border-line bg-surface shadow-lift sm:rounded-2xl">
        <div className="flex items-start gap-3 border-b border-line p-3 sm:gap-4 sm:p-5">
          {/* Phones (2026-12-22): the photo is a thumbnail beside the name, not a band of its own, so the price rows and a whole
              shop button are on the panel's first screen. From sm the big photo stands beside the rows as before. */}
          {img && <img src={img} alt="" className="h-16 w-16 shrink-0 rounded-lg bg-raised object-contain sm:hidden" />}
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-bold leading-snug text-fg sm:text-xl">{name || <span className="qv-shimmer inline-block h-5 w-48 rounded" />}</h2>
            {sub && <p className="mt-0.5 text-sm text-muted">{sub}</p>}
            {name && <ShareButton path={href} name={name} medium="card" offers={got?.offers} className="mt-2" />}
          </div>
          <button ref={closeRef} type="button" onClick={close} aria-label="Close" className="-mr-1 -mt-1 grid h-11 w-11 shrink-0 place-items-center rounded-full text-muted hover:bg-raised hover:text-ink">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        {/* Owner, 2026-12-06 (RiftCompare's quick view): the big picture on the left, the price rows and ads beside it. The
            market switcher and the 365-day chart are on the full page only, so the panel shows one list. Phones (UI pass
            2026-12-16): the picture is 120px, not 200px, so one more price row shows before the panel scrolls. */}
        <div className="flex-1 overflow-y-auto sm:grid sm:grid-cols-[220px_minmax(0,1fr)]">
          <div className="hidden self-start bg-raised p-5 sm:block">
            {img ? <img src={img} alt="" className="mx-auto block aspect-square w-full max-w-[120px] object-contain sm:max-w-[220px]" /> : <span className="p-2 text-center text-[11px] text-muted">No image yet</span>}
          </div>
          <div className="min-w-0 p-3 sm:p-5">
          {data === "loading" ? (
            <Skeleton />
          ) : data ? (
            <>
              <PriceTable switchMarket={false} ebayQuery={data.ebayQuery ?? undefined} tcgUrl={data.tcgUrl ?? undefined} offers={data.offers} shipTo={data.shipTo} fx={data.fx} productId={data.id} page="quickview" maxRows={10} amazon={data.amazon} tableId={null} image={data.img} cartTitle={data.name} />
              {/* The small eBay + TCGplayer pair, as on the card page (owner, 2026-11-03). Never Amazon here. Bigger tiles in the quick view (mobile fixes 2026-12-02). */}
              {data.ads && data.adSearch && <div className="mt-4"><CompactCardAds ads={data.ads} page="quickview" limit={4} {...data.adSearch} /></div>}
              {/* Card-care picks on Amazon (owner, 2026-12-16: "more amazon links on ... our other sites"): under the rows and the
                  eBay/TCGplayer pair, from amazon-accessory-qv. */}
              <AmazonAccessories productId={data.id} className="mt-4" />
            </>
          ) : (
            <p className="rounded-xl border border-line p-4 text-sm text-muted">Prices did not load. The full page has every price.</p>
          )}
          </div>
        </div>
        <div className="border-t border-line p-3 sm:p-4 sm:px-5">
          <Link href={href} onClick={hide} data-qv-full-page className="btn-primary flex min-h-11 w-full justify-center px-5 py-2 text-sm sm:min-h-14 sm:py-3.5 sm:text-base">
            See full page: price history and details <span aria-hidden>→</span>
          </Link>
        </div>
      </div>
    </div>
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
