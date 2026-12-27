"use client";
// TCG Prices' tiles for "Suggested for you" (components/SuggestPanel.tsx; rules and test sg1 in lib/suggest-panel.ts, owner 2026-12-27).
// The import's own sealed tiles (/api/takeover, CDN-held, no eBay call): the rest of the set of the product this visitor is on, or
// opened last, then the most popular sealed; never the product whose page this is. US: TCGplayer in US$. Elsewhere: the listing the
// import holds on the visitor's own eBay with its price, else a tagged eBay search with no price of ours. Every link goes through /go
// (from=suggest-tcg | suggest-ebay), so BuyClickTracker, the EPN customid and the Impact subId all name the panel.
import { usePathname } from "next/navigation";
import { track } from "@vercel/analytics";
import { ebaySearchUrl, goHref } from "@/lib/affiliate";
import { tcgAdPrice } from "@/lib/ad-price";
import { money } from "@/lib/format";
import { claimPromptSlot } from "@/lib/prompt-slot";
import type { Market } from "@/lib/site-types";
import { slugsOf } from "@/lib/suggest-panel";
import { xpArm, xpSeen } from "@/lib/xp";
import { NoPopupsForPremium } from "@/components/premium/NoPopupsForPremium";
import { useMarket } from "./ClientPrefs";
import { SuggestPanel, useSuggest, type SuggestItem } from "./SuggestPanel";

interface Tile { key: string; from: "page" | "viewed" | "set" | "hot"; href: string; image: string; name: string; cents: number; currency: string }

const idOf = (key: string) => Number(/^[et](\d+)/.exec(key)?.[1] ?? 0);
const ebayHome = (m: Market): "US" | "UK" | "AU" | "CA" => (m === "UK" || m === "AU" || m === "CA" ? m : "US");

async function load(path: string, seen: readonly string[], market: Market): Promise<{ items: SuggestItem[]; personal: boolean }> {
  const q = new URLSearchParams({ m: market });
  // The page's own product or set, else the newest one opened here (the route takes whichever of the two the slug names).
  const last = slugsOf(path)[0] ?? seen[0];
  if (last) {
    q.set("p", last);
    q.set("s", last);
    if (!slugsOf(path).length) q.set("v", "1");
  }
  const j = await fetch(`/api/takeover?${q}`)
    .then((r) => (r.ok ? (r.json() as Promise<{ ebay?: Tile[]; tcg?: Tile[] }>) : null))
    .catch(() => null);
  const tcg = (j?.tcg ?? []).filter((t) => t.from !== "page");
  const personal = tcg.some((t) => t.from !== "hot");
  if (market === "US") {
    return { personal, items: tcg.map((t) => ({ key: t.key, href: t.href.replace("from=takeover-tcg", "from=suggest-tcg"), image: t.image, name: t.name, price: tcgAdPrice(t.cents, market) })) };
  }
  // One row a product: its listing on the visitor's own eBay (a US listing is left out: it charges US$ and may not ship), else a search.
  const home = ebayHome(market);
  const local = new Map<number, Tile>();
  if (home !== "US") for (const t of j?.ebay ?? []) if (t.currency !== "USD" && !local.has(idOf(t.key))) local.set(idOf(t.key), t);
  return {
    personal,
    items: tcg.map((t) => {
      const held = local.get(idOf(t.key));
      return {
        key: t.key,
        href: held ? held.href.replace("from=takeover-ebay", "from=suggest-ebay") : goHref({ url: ebaySearchUrl(t.name, home), source: "ebay", market: home }, idOf(t.key) || undefined, "suggest-ebay"),
        image: t.image,
        name: t.name,
        price: held ? money(held.cents, held.currency) : null,
      };
    }),
  };
}

const TEST = { arm: (id: string) => xpArm(id), seen: (id: string) => xpSeen(id, Date.now(), true) };

function Suggested() {
  const path = usePathname() ?? "/";
  const { market } = useMarket();
  const s = useSuggest(path, TEST);
  if (!s) return null;
  return (
    <SuggestPanel
      key={path}
      site="tcgp"
      store={market === "US" ? "tcgplayer" : "ebay"}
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
