// Google Shopping product feeds as a store source (2026-11-29). A shop that is not on Shopify but sent us its Google
// Merchant feed (RSS 2.0 with the g: namespace, or Atom) is read here into the SAME CrawlListing the Shopify crawl
// produces, so everything after it is the crawl's own: pickByTitle (strict title matcher, TCGplayer price band), the
// vetting, the 72-hour carry, the store key, the funnel. The feed decides only what the shop says it sells and at what
// price; it never decides which product that is.
//
// Rules, each of which may only refuse:
//  - the price carries the market's currency (a feed in another currency is refused whole, never converted);
//  - new condition only; in stock (or on pre-order); a price above zero;
//  - the listing's link stays on the shop's own host over https (a feed cannot send a visitor somewhere else);
//  - the game is read from the title and product type by the lines' crawl words; no game, or two, is no listing;
//  - it is one request a run, through StoreSession (robots.txt, our User-Agent, a 401/403/429 or challenge stops it).
import type { GameLine, Market } from "@/lib/site-types";
import { CURRENCY } from "@/lib/site-types";
import { lineOfCollection, storeIdentity, type CrawlListing, type CrawlStoreRun } from "./crawl";
import { isPreorder } from "./match";
import { RequestBudget, StopStore, StoreSession, type PoliteOptions } from "./polite-http";

/** One entry of data/crawl/feeds.json: a shop and the Google Shopping feed it sent us. */
export interface FeedStore {
  key: string;
  name: string;
  /** The shop's own site (its listings must link here). */
  base: string;
  market: Market;
  /** The feed's full https URL (it may live on another host of the shop, such as a CDN). */
  feed: string;
}

export interface FeedItem {
  id?: string;
  title: string;
  link: string;
  /** The price as the feed prints it: the sale price when one is set, else the price. */
  priceText: string;
  availability: string;
  condition?: string;
  productType?: string;
}

// ── XML, as much as a flat product feed needs ───────────────────────────────

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
export function decodeXml(s: string): string {
  // CDATA is literal text: entities are decoded only outside it.
  return s
    .split(/(<!\[CDATA\[[\s\S]*?\]\]>)/)
    .map((part) => (part.startsWith("<![CDATA[") ? part.slice(9, -3) : decodeEntities(part)))
    .join("")
    .trim();
}
function decodeEntities(s: string): string {
  return s
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
      if (e[0] === "#") {
        const n = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m;
      }
      return ENTITIES[e.toLowerCase()] ?? m;
    });
}

/** The text of the first <name> or <g:name> in an item, or undefined. */
function tag(item: string, name: string): string | undefined {
  const m = new RegExp(`<(?:g:)?${name}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:g:)?${name}>`, "i").exec(item);
  return m ? decodeXml(m[1]) : undefined;
}

function linkOf(item: string): string | undefined {
  const t = tag(item, "link");
  if (t) return t;
  const m = /<link\b[^>]*\bhref\s*=\s*"([^"]+)"/i.exec(item); // Atom
  return m ? decodeXml(m[1]) : undefined;
}

const NOW_WINDOW = (range: string | undefined, now: number): boolean => {
  // sale_price_effective_date: "2026-11-27T00:00-0800/2026-12-01T00:00-0800"
  if (!range) return true;
  const [a, b] = range.split("/").map((x) => Date.parse(x.trim()));
  return (!Number.isFinite(a) || a <= now) && (!Number.isFinite(b) || now <= b);
};

/** Every <item> (RSS) or <entry> (Atom) of a Google Shopping feed. Items with no title, link or price are skipped. */
export function parseFeed(xml: string, now = Date.now()): FeedItem[] {
  const out: FeedItem[] = [];
  const re = /<(item|entry)\b[^>]*>([\s\S]*?)<\/\1>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml))) {
    // Nested blocks carry their own <g:price> (shipping, installment, subscription): never the item's price.
    const it = m[2].replace(/<(?:g:)?(shipping|installment|subscription_cost|loyalty_points|tax|unit_pricing_measure|unit_pricing_base_measure)\b[^>]*>[\s\S]*?<\/(?:g:)?\1>/gi, "");
    const title = tag(it, "title");
    const link = linkOf(it);
    const sale = tag(it, "sale_price");
    const price = sale && NOW_WINDOW(tag(it, "sale_price_effective_date"), now) ? sale : tag(it, "price");
    if (!title || !link || !price) continue;
    out.push({
      ...(tag(it, "id") ? { id: tag(it, "id") } : {}),
      title,
      link,
      priceText: price,
      availability: (tag(it, "availability") ?? "").toLowerCase().replace(/[\s-]+/g, "_"),
      ...(tag(it, "condition") ? { condition: tag(it, "condition")!.toLowerCase() } : {}),
      ...(tag(it, "product_type") ? { productType: tag(it, "product_type") } : {}),
    });
  }
  return out;
}

/** "12.99 EUR", "1.299,00 EUR", "EUR 12,99": the amount in cents and the currency, or null. */
export function parsePrice(text: string): { cents: number; currency: string } | null {
  const cur = /\b([A-Za-z]{3})\b/.exec(text)?.[1]?.toUpperCase();
  const num = /\d[\d.,\s]*/.exec(text)?.[0].replace(/\s/g, "");
  if (!cur || !num) return null;
  let s = num.replace(/[.,]+$/, "");
  const dot = s.lastIndexOf(".");
  const comma = s.lastIndexOf(",");
  if (dot >= 0 && comma >= 0) s = dot > comma ? s.replace(/,/g, "") : s.replace(/\./g, "").replace(",", ".");
  else if (comma >= 0) s = /,\d{1,2}$/.test(s) && (s.match(/,/g) ?? []).length === 1 ? s.replace(",", ".") : s.replace(/,/g, "");
  else if ((s.match(/\./g) ?? []).length > 1) s = s.replace(/\./g, "");
  const cents = Math.round(Number(s) * 100);
  return Number.isFinite(cents) && cents > 0 ? { cents, currency: cur } : null;
}

const hostOf = (url: string): string => {
  try {
    return new URL(url).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return "";
  }
};

export type FeedRefusal = "no-price" | "currency" | "condition" | "link" | "no-game";

/** One feed item as the crawl's listing, or why not. `lines` are the game lines whose words name a game. */
export function feedListing(item: FeedItem, store: Pick<FeedStore, "base" | "market">, lines: readonly Pick<GameLine, "id" | "crawl" | "ownCrawl">[]): { listing: CrawlListing } | { refuse: FeedRefusal } {
  if (item.condition && item.condition !== "new") return { refuse: "condition" };
  const price = parsePrice(item.priceText);
  if (!price) return { refuse: "no-price" };
  if (price.currency !== CURRENCY[store.market]) return { refuse: "currency" };
  let url: URL;
  try {
    url = new URL(item.link);
  } catch {
    return { refuse: "link" };
  }
  if (url.protocol !== "https:" || hostOf(item.link) !== hostOf(store.base)) return { refuse: "link" };
  const named = lines.map((l) => ({ id: l.id, crawl: l.crawl ?? l.ownCrawl }));
  const line = lineOfCollection({ handle: "", title: `${item.title} ${item.productType ?? ""}` }, named);
  if (!line) return { refuse: "no-game" };
  const a = item.availability;
  const inStock = a === "in_stock" || a === "instock" || a === "preorder" || a === "pre_order";
  const pre = a === "preorder" || a === "pre_order" || isPreorder(item.title);
  return {
    listing: { lines: [line], title: item.title, url: item.link, cents: price.cents, inStock, ...(pre ? { preorder: true } : {}), ids: [] },
  };
}

/** Feeds larger than this are not read (the largest a shop of ours sends is a few MB). */
export const MAX_FEED_BYTES = 60_000_000;

export interface FeedRunOptions extends Omit<PoliteOptions, "budget" | "perStoreCap"> {
  lines: readonly Pick<GameLine, "id" | "crawl" | "ownCrawl">[];
  log?: (s: string) => void;
}

const hostOfBase = (base: string) => hostOf(base) || base;

/** Reads each feed once (robots.txt and the feed: two requests), as one store of the crawl each. */
export async function runFeeds(stores: readonly FeedStore[], o: FeedRunOptions): Promise<CrawlStoreRun[]> {
  const out: CrawlStoreRun[] = [];
  for (const st of stores) {
    const base = st.base.replace(/\/+$/, "");
    const run: CrawlStoreRun = { own: true, host: hostOfBase(base), key: st.key, name: st.name, base, market: st.market, ok: false, requests: 0, listings: [] };
    out.push(run);
    let feedUrl: URL;
    try {
      feedUrl = new URL(st.feed);
      if (feedUrl.protocol !== "https:") throw new Error("not https");
    } catch {
      run.reason = "bad feed url";
      continue;
    }
    const s = new StoreSession(feedUrl.origin, { ...o, budget: new RequestBudget(4), perStoreCap: 4 });
    try {
      const body = await s.getText(`${feedUrl.pathname}${feedUrl.search}`);
      if (body == null) run.reason = s.failures ? "feed did not answer" : "feed not available (robots.txt or not found)";
      else if (body.length > MAX_FEED_BYTES) run.reason = `feed too large (${body.length} bytes)`;
      else {
        const items = parseFeed(body, (o.now ?? Date.now)());
        const refused: Record<string, number> = {};
        const byLink = new Map<string, CrawlListing>();
        for (const it of items) {
          const r = feedListing(it, st, o.lines);
          if ("refuse" in r) {
            refused[r.refuse] = (refused[r.refuse] ?? 0) + 1;
            continue;
          }
          const k = `${r.listing.url}\n${r.listing.title}`; // one product page may carry several variants as items
          const cur = byLink.get(k);
          if (!cur || (r.listing.inStock && !cur.inStock) || (r.listing.inStock === cur.inStock && r.listing.cents < cur.cents)) byLink.set(k, r.listing);
        }
        run.listings = [...byLink.values()];
        // A feed in another currency, or one that names no item at all, is a shop we cannot read, not an empty shelf.
        const unreadable = (refused.currency ?? 0) + (refused["no-price"] ?? 0) + (refused.link ?? 0);
        if (!items.length) run.reason = "feed holds no items";
        else if ((refused.currency ?? 0) * 2 >= items.length) run.reason = `currency-mismatch: feed is not in ${CURRENCY[st.market]}`;
        else if (!run.listings.length && unreadable * 2 >= items.length) run.reason = `no usable listings: ${JSON.stringify(refused)} (check the shop's base and feed currency)`;
        else run.ok = true;
        o.log?.(`[feeds] ${st.key} (${st.market}): ${items.length} items, ${run.listings.length} listings, refused ${JSON.stringify(refused)}`);
      }
    } catch (e) {
      if (!(e instanceof StopStore)) throw e;
      run.reason = e.message;
    }
    run.requests = s.requests;
    if (!run.ok) o.log?.(`[feeds] ${st.key} (${st.market}): not read, ${run.reason}`);
  }
  return out;
}

export const feedIdentity = (s: Pick<FeedStore, "base" | "market">) => storeIdentity(s.base, s.market);

/** The ops monitor's check: each feed shop was read within 54 hours (meta.crawl.seen). Amber when some were not, red when none were. */
export function feedVerdict(seen: Readonly<Record<string, string>> | undefined, feeds: readonly Pick<FeedStore, "key" | "base" | "market">[], nowMs: number): { status: "ok" | "warn" | "fail"; detail: string } {
  if (!feeds.length) return { status: "ok", detail: "no feed shops" };
  if (!feeds.some((f) => seen?.[feedIdentity(f)])) return { status: "warn", detail: `${feeds.map((f) => f.key).join(", ")} not read yet (the next import records it)` };
  const stale = feeds.filter((f) => !((nowMs - Date.parse(seen?.[feedIdentity(f)] ?? "")) / 3_600_000 <= 54)).map((f) => f.key);
  if (!stale.length) return { status: "ok", detail: `${feeds.length} feed shops read within 54h` };
  return { status: stale.length === feeds.length ? "fail" : "warn", detail: `not read within 54h: ${stale.join(", ")}` };
}
