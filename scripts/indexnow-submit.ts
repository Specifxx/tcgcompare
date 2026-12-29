// Tells IndexNow which pages changed, and only those (Grok growth report, owner, 2026-11-17). Bing takes it, and Copilot, Yahoo and most
// of DuckDuckGo answer from Bing's index; Google does not. It runs once the release is live (scripts/wait-release.sh): a page pinged
// sooner is read as it was or, when it is new, as a 404. A page is sent when
//   - it was never sent: every page the sitemap lists, and every product and set page these engines may list though Google may not
//     (lib/robots-meta.ts). Never a page noindex for everyone (Bing flagged eight we had pinged, 14 Dec 2026);
//   - a set, pre-order, game or type page's first line (lib/answer-lines.ts) names another price or shop, or is worded anew. Its day is
//     left out: a line that only grew a day older is no change. Until 2026-12-22 these pages went once and never again;
//   - it is the home page or a list of the day's prices (DAILY), once a day; or a guide, when it is edited;
//   - a product's cheapest in-stock US store price moved 5% or more, or the sentence on every product page is worded anew.
// At most 1,000 URLs a run: lists, sets and guides first, then products, dearest first. What does not fit stays due. What was sent is
// data/state/indexnow.json (public: prices and fingerprints only), committed by refresh-prices.yml.
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import sitemap from "@/app/sitemap";
import { asiaPath } from "@/lib/asia/paths";
import { groupsFor, lastRead } from "@/lib/asia/data";
import { asiaPages } from "@/lib/asia/render";
import { gameAnswer, productAnswer, setAnswer } from "@/lib/answer-lines";
import { partsText, type Part } from "@/lib/answer-parts";
import { indexSignals, meta, priceOf, products, setById, setIndexable, setListing } from "@/lib/data";
import { gameSealed, gameTypeHubs, gameViews, hubItem, typeHubListing } from "@/lib/game-hubs";
import { preorderSetList, sealedHubs, sealedSets, setAnswerInput } from "@/lib/hubs";
import { productListing } from "@/lib/indexing";
import { indexNowKey } from "@/lib/indexnow-key";
import { posts } from "@/lib/posts";
import { preorderListing, preorderPath, todayIso } from "@/lib/preorders";
import { storeName } from "@/lib/share";
import { SITE_URL } from "@/lib/site";
import type { Offer } from "@/lib/site-types";

export const MOVE_PCT = 5;
export const MAX_URLS = 1000;
/** What a page was when it was sent: its price in cents, a fingerprint of its words, or null when it has neither to compare. */
export type Sent = number | string | null;
export interface Page { url: string; is: Sent }
/** `words`: the sentence every product page carries, as it stood when the product pages were sent. */
export interface IndexNowState { sent: Record<string, Sent>; words?: string; at: string }

export const fingerprint = (text: string): string => createHash("sha1").update(text).digest("hex").slice(0, 8);

/** Pure: is this page news to an engine that was last told of it as `was` (undefined: never)? */
export function changed(was: Sent | undefined, is: Sent): boolean {
  if (was === undefined) return true;
  if (is === null) return false;
  if (typeof was === "number" && typeof is === "number") return Math.abs(is - was) / was >= MOVE_PCT / 100;
  return was !== is;
}

/** Pure: the changed pages to send this run: those with words of their own first, then products, dearest first. */
export function pick(pages: readonly Page[], sent: Record<string, Sent>): string[] {
  const weight = (is: Sent) => (typeof is === "string" ? Number.MAX_SAFE_INTEGER : is ?? 0);
  return pages.filter((p) => changed(sent[p.url], p.is)).sort((a, b) => weight(b.is) - weight(a.is)).slice(0, MAX_URLS).map((p) => p.url);
}

function cheapestStore(id: number): number | null {
  let best: number | null = null;
  for (const o of priceOf(id).offers) {
    if (o.source === "ebay" || o.source === "amazon" || o.source === "tcgplayer" || !o.inStock || !(o.cents > 0) || o.currency !== "USD") continue;
    if (best == null || o.cents < best) best = o.cents;
  }
  return best;
}

const wordsOf = (parts: readonly Part[]): string => fingerprint(partsText(parts));

/** The sentence every product page carries, written for one made-up product: when it reads differently, all of them do. */
export function productWords(): string {
  const offer = { source: "store", market: "US", currency: "USD", cents: 100, inStock: true } as Offer;
  return wordsOf(productAnswer({ name: "Product", upcoming: false, offers: [offer], day: null, dayRead: () => null, storeName: () => "Store" }, "US"));
}

/** The home page and the lists that show each day's prices. */
const DAILY = ["/", "/sealed", "/sets", "/games", "/preorders", "/movers", "/tools/deal-finder", "/drops"];

/** Every page these engines may list, with what to compare it by. */
export function pages(): Page[] {
  const today = meta()?.updatedAt?.slice(0, 10) ?? todayIso();
  const is = new Map<string, Sent>();
  for (const p of products()) if (p.kind === "sealed") is.set(`/card/${p.slug}`, cheapestStore(p.id));
  for (const p of [...DAILY, ...sealedHubs().map((h) => `/sealed/${h.slug}`)]) is.set(p, today);
  for (const p of posts()) is.set(`/blog/${p.slug}`, fingerprint(JSON.stringify(p)));
  for (const s of sealedSets()) {
    const words = wordsOf(setAnswer({ ...setAnswerInput(s), day: null }, "US"));
    is.set(`/sets/${s.slug}`, words).set(preorderPath(s), words);
  }
  for (const { line } of gameViews()) {
    const words = (items: ReturnType<typeof gameSealed>, type?: string) =>
      wordsOf(gameAnswer({ short: line.seo?.name ?? line.short, items: items.map(hubItem), type, day: null, today: todayIso(), storeName }, "US"));
    is.set(`/games/${line.slug}`, words(gameSealed(line)));
    for (const h of gameTypeHubs(line)) is.set(`/games/${line.slug}/${h.slug}`, words(h.items, h.type));
  }
  // The Japanese, Korean and Chinese pages (/sitemap-asia.xml): Naver and Yandex hear of them here too. Lists once a day, a box when a local price moves.
  const asia = asiaPages().map(({ l, en }) => {
    const box = /^\/card\/(.+)$/.exec(en)?.[1];
    const url = asiaPath(l, en);
    is.set(url, box ? fingerprint(groupsFor(box, l).map((g) => g.live.map((r) => r.price).join()).join(";")) : lastRead().slice(0, 10));
    return `${SITE_URL}${url}`;
  });
  // The sitemap is Google's short list (lib/google-core.ts), so what it leaves out for Google's sake is added here.
  const hubs = gameViews().flatMap(({ line }) => [`/games/${line.slug}`, ...gameTypeHubs(line).filter((h) => typeHubListing(line.id, h.items.length, h.slug) !== "nobody").map((h) => `/games/${line.slug}/${h.slug}`)]);
  const open = [
    ...asia,
    ...sitemap().map((e) => e.url),
    ...[...hubs, "/price-report", ...preorderSetList().filter((s) => preorderListing(s, setIndexable) !== "nobody").map(preorderPath)].map((p) => `${SITE_URL}${p}`),
    ...sealedSets().filter((s) => setListing(s.id) !== "nobody").map((s) => `${SITE_URL}/sets/${s.slug}`),
    ...products().filter((p) => p.kind === "sealed" && productListing(p, indexSignals(p), setById(p.setId)) !== "nobody").map((p) => `${SITE_URL}/card/${p.slug}`),
  ];
  return [...new Set(open)].map((url) => ({ url, is: is.get(new URL(url).pathname) ?? null }));
}

async function main() {
  const key = indexNowKey();
  const file = path.join(process.cwd(), "data/state/indexnow.json");
  let state: IndexNowState = { sent: {}, at: "" };
  try { state = JSON.parse(fs.readFileSync(file, "utf8")); } catch {}
  const words = productWords();
  if (state.words !== words) for (const url of Object.keys(state.sent)) if (url.startsWith(`${SITE_URL}/card/`)) delete state.sent[url];
  const all = pages();
  const urls = pick(all, state.sent);
  if (!urls.length) return console.log("[indexnow] no page changed, nothing sent");
  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ host: new URL(SITE_URL).host, key, keyLocation: `${SITE_URL}/indexnow-key.txt`, urlList: urls }),
  });
  console.log(`[indexnow] ${res.status} for ${urls.length} URLs`);
  if (res.status >= 200 && res.status < 300) {
    const byUrl = new Map(all.map((p) => [p.url, p.is]));
    for (const u of urls) state.sent[u] = byUrl.get(u) ?? null;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify({ sent: state.sent, words, at: new Date().toISOString() } satisfies IndexNowState));
  }
}
if (process.argv[1]?.endsWith("indexnow-submit.ts")) main();
