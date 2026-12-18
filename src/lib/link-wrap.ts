// Shared-link wrapper (owner, 2026-12-18: "when people share a TCGplayer link it's wrapped into our affiliate"). A person pastes a
// TCGplayer, eBay or Amazon product link and gets a short tcgprices.app/l/... link to share instead. The short link opens OUR price
// comparison for that product (or our search for its words when we don't carry it), never the marketplace directly: our page's
// TCGplayer, eBay and Amazon rows are already tagged, so a shopper who buys there still earns for us.
//
// Why never straight to TCGplayer/eBay (DECISIONS.md, 2026-12-18): eBay's Network Agreement bars third parties ("Agents") spreading
// our tracking links without EPN's written OK (3.C), bars middle-server redirects that hide the referring source (Exhibit A 3.4) and
// bars any reward for a click to eBay (Exhibit A 2.1); TCGplayer's Partner Guidelines bar "ways not intended" and personal use. A link
// to our own page is ours to share, by anyone, anywhere. Members' shares may earn giveaway points only for visits to our pages
// (never for a click on a store, eBay or TCGplayer link).
//
// Pure: the tool, the /l route and the tests agree. Nothing here fetches a marketplace page.
import { parseLink, slugWords, normaliseHost } from "./link-check";

/** Where a wrapped link is shared, kept short: it rides in the URL (s=), the wrap_visit event and the /go sub id (w<surface>). */
export const WRAP_SURFACES = ["tool", "discord", "copy", "ig", "x", "reddit", "fb", "chat", "other"] as const;
export type WrapSurface = (typeof WRAP_SURFACES)[number];

export const WRAP_SURFACE_LABEL: Record<WrapSurface, string> = {
  tool: "Anywhere",
  discord: "Discord",
  copy: "Copied link",
  ig: "Instagram",
  x: "X",
  reddit: "Reddit",
  fb: "Facebook",
  chat: "Group chat or text",
  other: "Somewhere else",
};

/** The Compare sites a wrapped link may say it came from (f=), so a sister's tool or bot is credited in the visit event. */
export const WRAP_FROM = ["tcgp", "rc", "dex", "mtg", "oc", "hub"] as const;
export type WrapFrom = (typeof WRAP_FROM)[number];

export function wrapSurface(s: string | null | undefined): WrapSurface | null {
  return (WRAP_SURFACES as readonly string[]).includes(s ?? "") ? (s as WrapSurface) : null;
}
export function wrapFrom(s: string | null | undefined): WrapFrom | null {
  return (WRAP_FROM as readonly string[]).includes(s ?? "") ? (s as WrapFrom) : null;
}

export type SharedLink =
  /** A TCGplayer product page: its product id is our product id (this site's ids ARE TCGplayer's). */
  | { kind: "tcgplayer"; id: number; words: string }
  /** eBay, Amazon or any other page: matched only by its words, through our search. */
  | { kind: "words"; market: "eBay" | "Amazon" | "TCGplayer" | null; words: string };

const MAX_WORDS = 80;

const clip = (w: string) => w.replace(/\s+/g, " ").trim().slice(0, MAX_WORDS).trim();

/** What a pasted link is, for wrapping; null when it isn't a link or names nothing we could look for. */
export function readSharedLink(input: string): SharedLink | null {
  const p = parseLink(input);
  if (!p) return null;
  let url: URL | null = null;
  try {
    const m = /(https?:\/\/[^\s<>"']+)|((?:[a-z0-9-]+\.)+[a-z]{2,}(?::\d+)?\/[^\s<>"']*)/i.exec(input.trim());
    url = m ? new URL(m[1] ?? `https://${m[2]}`) : null;
  } catch {
    url = null;
  }
  const host = normaliseHost(p.host);
  if (/(^|\.)tcgplayer\.com$/.test(host)) {
    const id = /\/product\/(\d{1,9})(?:\/|$)/.exec(url?.pathname ?? p.path)?.[1];
    // TCGplayer's slug starts with the game ("pokemon-sv-prismatic-evolutions-..."); keep it, our search reads game words.
    const words = clip(slugWords((url?.pathname ?? p.path).toLowerCase()));
    if (id && Number(id) > 0) return { kind: "tcgplayer", id: Number(id), words };
    const q = url?.searchParams.get("q");
    return q || words ? { kind: "words", market: "TCGplayer", words: clip(q || words) } : null;
  }
  const isEbay = /(^|\.)ebay\.[a-z.]+$/.test(host);
  const isAmazon = /(^|\.)amazon\.[a-z.]+$|(^|\.)amzn\.(to|eu|asia)$|^a\.co$/.test(host);
  const q = isEbay ? url?.searchParams.get("_nkw") : isAmazon ? url?.searchParams.get("k") : null;
  const words = clip(q || p.words);
  if (!words) return null;
  return { kind: "words", market: isEbay ? "eBay" : isAmazon ? "Amazon" : null, words };
}

/** The short path for a read link: /l/<tcgplayer id> or /l/q, with the surface, the site it came from and the words. */
export function wrapPath(link: SharedLink, surface: WrapSurface, from: WrapFrom = "tcgp"): string {
  const qs = new URLSearchParams();
  qs.set("s", surface);
  if (from !== "tcgp") qs.set("f", from);
  if (link.words) qs.set("w", link.words);
  return `/l/${link.kind === "tcgplayer" ? link.id : "q"}?${qs.toString()}`;
}

/** Where a short link lands on our site. `slugOf` finds our product page by its TCGplayer id (null when we don't carry it). */
export function wrapTarget(ref: string, q: URLSearchParams, slugOf: (id: number) => string | null): { path: string; matched: boolean } {
  const surface = wrapSurface(q.get("s")) ?? "other";
  const tags = new URLSearchParams({ utm_source: "wrap", utm_medium: surface });
  const id = /^\d{1,9}$/.test(ref) ? Number(ref) : 0;
  const slug = id > 0 ? slugOf(id) : null;
  if (slug) return { path: `/card/${encodeURIComponent(slug)}?${tags}`, matched: true };
  const words = clip(q.get("w") ?? "");
  if (words) {
    const s = new URLSearchParams({ q: words });
    return { path: `/search?${s}&${tags}`, matched: false };
  }
  return { path: `/?${tags}`, matched: false };
}

/** The /go sub id token for a click that a wrapped link brought (lib/affiliate.ts subId): "wdiscord", "wig"…; null for none. */
export function wrapSubToken(w: string | null | undefined): string | null {
  const s = wrapSurface(w);
  return s ? `w${s}` : null;
}

/** A sub id with the wrap token as its LAST part, kept inside subId()'s 60 characters (the token survives; the earnings read it from the end). */
export function withWrap(sub: string, token: string | null): string {
  return token ? `${sub.slice(0, 60 - token.length - 1).replace(/-+$/, "")}-${token}` : sub;
}

/** The disclosure every wrapped link is shared under (FTC; TCGplayer and EPN both ask for one). */
export const WRAP_DISCLOSURE = "Opens TCG Prices' price comparison. If you buy through a store, eBay or TCGplayer link there, TCG Prices may earn a commission at no extra cost to you.";
