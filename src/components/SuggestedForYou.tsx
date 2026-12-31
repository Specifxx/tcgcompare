"use client";
// TCG Prices' tiles for "Suggested for you" (components/SuggestPanel.tsx; rules in lib/suggest-panel.ts, owner 2026-12-27 and 28: every
// visitor who isn't Premium, TCGplayer and eBay taking turns).
// The import's own sealed tiles (/api/takeover, CDN-held, no eBay call): the rest of the set of the product this visitor is on, or
// opened last, its game's cases and boxes, then the site's line-up (lib/ad-lineup.ts); never the product whose page this is. TCGplayer: always in US$. eBay: the listing the
// import holds on the visitor's own eBay with its price, else a tagged eBay search with no price of ours. Every link goes through /go
// (from=suggest-tcg | suggest-ebay), so BuyClickTracker, the EPN customid and the Impact subId all name the panel.
import { usePathname } from "next/navigation";
import { track } from "@vercel/analytics";
import { ebaySearchUrl, goHref } from "@/lib/affiliate";
import { tcgAdPrice } from "@/lib/ad-price";
import { money } from "@/lib/format";
import { findLine, loadFinds, orderFinds, withFinds } from "@/lib/cheaper-find";
import { claimPromptSlot } from "@/lib/prompt-slot";
import type { Market } from "@/lib/site-types";
import { mixStores, slugsOf } from "@/lib/suggest-panel";
import { NoPopupsForPremium } from "@/components/premium/NoPopupsForPremium";
import { useMarket } from "./ClientPrefs";
import { SuggestPanel, useSuggest, type SuggestItem } from "./SuggestPanel";

interface Tile { key: string; from: "page" | "viewed" | "set" | "game" | "hot"; href: string; image: string; name: string; cents: number; currency: string }

const idOf = (key: string) => Number(/^[et](\d+)/.exec(key)?.[1] ?? 0);
const idOfGo = (href: string) => new URLSearchParams(href.split("?")[1]).get("p") ?? href;
const ebayHome = (m: Market): "US" | "UK" | "AU" | "CA" => (m === "UK" || m === "AU" || m === "CA" ? m : "US");

async function load(path: string, seen: readonly string[], market: Market): Promise<{ items: SuggestItem[]; personal: boolean; lead?: string }> {
  const q = new URLSearchParams({ m: market, g: "1" });
  // The page's own product or set, else the newest one opened here (the route takes whichever of the two the slug names).
  const last = slugsOf(path)[0] ?? seen[0];
  if (last) {
    q.set("p", last);
    q.set("s", last);
    if (!slugsOf(path).length) q.set("v", "1");
  }
  const [j, found] = await Promise.all([
    fetch(`/api/takeover?${q}`)
      .then((r) => (r.ok ? (r.json() as Promise<{ ebay?: Tile[]; tcg?: Tile[] }>) : null))
      .catch(() => null),
    loadFinds(market),
  ]);
  const pool = (j?.tcg ?? []).filter((t) => t.from !== "page");
  const personal = pool.some((t) => t.from !== "hot");
  const tcg = pool.map((t) => ({ key: String(idOf(t.key)), href: t.href.replace("from=takeover-tcg", "from=suggest-tcg"), image: t.image, name: t.name, price: tcgAdPrice(t.cents, market) }));
  // The visitor's own eBay: a listing the import holds there (elsewhere a US listing charges US$ and may not ship, so it is a search).
  const home = ebayHome(market);
  const abroad = home === "US" && market !== "US";
  const held = new Map<string, Tile>();
  if (!abroad) for (const t of j?.ebay ?? []) if (t.from !== "page" && (home === "US" || t.currency !== "USD") && !held.has(String(idOf(t.key)))) held.set(String(idOf(t.key)), t);
  const live = [...held].map(([key, t]) => ({ key, href: t.href.replace("from=takeover-ebay", "from=suggest-ebay"), image: t.image, name: t.name, price: money(t.cents, t.currency) as string | null }));
  // A search shows the product after the one TCGplayer's turn shows, so a pair is never the same box twice.
  const search = pool
    .slice(1)
    .filter((t) => !held.has(String(idOf(t.key))))
    .map((t) => ({ key: String(idOf(t.key)), href: goHref({ url: ebaySearchUrl(t.name, home), source: "ebay", market: home }, idOf(t.key) || undefined, "suggest-ebay"), image: t.image, name: t.name, price: null }));
  const usual: SuggestItem[] = mixStores(tcg, live.length >= 3 ? live : [...live, ...search]);
  // A real listing under the shops' prices goes first, what this browser opened before anything else (lib/cheaper-find.ts). A tile is
  // named by its product id here, which a find carries in its /go link.
  // Every game shares this list: once we know what they are looking at, another game's bargain is not a suggestion for them.
  const all = orderFinds(found, seen, path, Date.now());
  const near = all.filter((f) => f.why !== "popular");
  const finds = near.length || personal ? near : all;
  const led = withFinds(finds, usual, (f) => ({ key: idOfGo(f.href), href: f.href, image: f.imageUrl!, name: f.name, store: f.venue, price: money(f.totalCents, f.currency), find: findLine(f) }));
  const first = new Set<string>();
  return { ...led, personal, items: led.items.filter((t) => !first.has(t.key) && first.add(t.key)) };
}

function Suggested() {
  const path = usePathname() ?? "/";
  const { market } = useMarket();
  const s = useSuggest(path);
  if (!s) return null;
  return (
    <SuggestPanel
      key={path}
      site="tcgp"
      path={path}
      view={s.view}
      claim={() => claimPromptSlot("suggest")}
      load={() => load(path, s.seen, market)}
      onEvent={(k, v) => {
        try {
          track("suggest", { k, v });
        } catch {
          /* analytics never gets in the way */
        }
      }}
    />
  );
}

/** Never for Premium members (owner, 2026-12-13): see NoPopupsForPremium. */
export function SuggestedForYou() {
  return (
    <NoPopupsForPremium>
      <Suggested />
    </NoPopupsForPremium>
  );
}
