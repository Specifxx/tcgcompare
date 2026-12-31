"use client";
// The leaderboard's drawing (test lb1; what and where: lib/leaderboard.ts; look: styles/shop.css .lb*).
//   • One shop a visitor, by the coin in lib/xp.ts: "ebay", "tcg", or "off" (a third see no bar, and are counted the same way).
//   • The page's height never moves: the arm is stamped on <html> before the first paint and CSS holds the bar's box from then on.
//     Browser only, so no crawler reads an ad in the HTML. It scrolls away with the page: never sticky, no timer, nothing to close.
//   • TCGplayer's prices stay in US$; an eBay price is a held listing's own. Never Amazon, never "the cheapest", never a store row.
//   • Every link is rel sponsored through /go under leaderboard-tcg or leaderboard-ebay.
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { tcgAdPrice } from "@/lib/ad-price";
import { ebaySearchUrl, goHref } from "@/lib/affiliate";
import { CORE_QUIET } from "@/lib/core-quiet";
import { money } from "@/lib/format";
import { ebayHome } from "@/lib/home-ads";
import { leaderboardOn, leaderboardQuery, leaderboardTiles, type LbSource } from "@/lib/leaderboard";
import { xpArm, xpSeen } from "@/lib/xp";
import { CaseTag } from "./CaseTag";
import { useMarket } from "./ClientPrefs";

type Shop = "tcg" | "ebay";
interface Tile { href: string; image: string; name: string; price: string | null; near: boolean }
type Pool = { ebay?: (LbSource & { key: string })[]; tcg?: (LbSource & { key: string })[] };

const REL = "sponsored nofollow noopener";
const NAME = { tcg: "TCGplayer", ebay: "eBay" } as const;

export function Leaderboard({ tcgplayerUrl }: { tcgplayerUrl: string }) {
  const path = usePathname() || "/";
  if (CORE_QUIET || !leaderboardOn(path)) return null;
  return <Bar key={path} path={path} tcgplayerUrl={tcgplayerUrl} />;
}

function Bar({ path, tcgplayerUrl }: { path: string; tcgplayerUrl: string }) {
  const { market } = useMarket();
  const [shop, setShop] = useState<Shop | null>(null);
  const [tiles, setTiles] = useState<Tile[] | null>(null);

  useEffect(() => {
    if (document.documentElement.matches(".capacitor-native")) return;
    // Counted the same in all three arms, before anything is asked for or drawn.
    xpSeen("lb1");
    const arm = xpArm("lb1");
    if (arm === "tcg" || arm === "ebay") setShop(arm);
  }, []);

  useEffect(() => {
    if (!shop) return;
    let live = true;
    const home = ebayHome(market);
    fetch(leaderboardQuery(path, market))
      .then((r) => (r.ok ? (r.json() as Promise<Pool>) : null))
      .catch(() => null)
      .then((j) => {
        if (!live) return;
        const near = (t: LbSource) => t.from === "set" || t.from === "game";
        const tcg = leaderboardTiles("tcg", j?.tcg ?? [], market, Date.now());
        if (shop === "tcg") return setTiles(tcg.map((t) => ({ ...t, near: near(t), href: t.href.replace("from=takeover-tcg", "from=leaderboard-tcg"), price: tcgAdPrice(t.cents, market) })));
        const held = leaderboardTiles("ebay", j?.ebay ?? [], market, Date.now());
        if (held.length) return setTiles(held.map((t) => ({ ...t, near: near(t), href: t.href.replace("from=takeover-ebay", "from=leaderboard-ebay"), price: money(t.cents, t.currency) })));
        // No listing held on the visitor's own eBay: the same products as searches there, with no price of ours.
        setTiles(tcg.map((t) => ({ ...t, near: near(t), price: null, href: goHref({ url: ebaySearchUrl(t.name, home), source: "ebay", market: home }, Number(t.key.slice(1)) || undefined, "leaderboard-ebay") })));
      });
    return () => {
      live = false;
    };
  }, [shop, path, market]);

  if (!shop) return <div className="lb" aria-hidden="true" />;
  const home = ebayHome(market);
  const all = shop === "tcg" ? goHref({ url: tcgplayerUrl, source: "tcgplayer", market: "US" }, undefined, "leaderboard-tcg") : goHref({ url: ebaySearchUrl("trading card game sealed booster box", home), source: "ebay", market: home }, undefined, "leaderboard-ebay");
  const near = !!tiles?.length && tiles.every((t) => t.near);
  return (
    <aside className={`lb lb-${shop}`} data-ad="leaderboard" aria-label={`Ad: sealed products on ${NAME[shop]}`}>
      <div className="lb-say">
        <p className="lb-shop">
          {shop === "tcg" ? "TCGplayer" : <EbayWord />} <span className="had-ad">Ad</span>
        </p>
        <p className="lb-sub">{near ? "More like this" : "Popular sealed today"}</p>
      </div>
      <ul className="lb-row">
        {(tiles ?? []).map((t) => (
          <li key={t.href}>
            <a href={t.href} target="_blank" rel={REL} className="lb-tile" aria-label={`${t.name}${t.price ? `, ${t.price}` : ""}, on ${NAME[shop]}`}>
              <span className="had-plate">
                <img src={t.image.replace(/_200w\.jpg$/, "_400w.jpg")} alt={t.name} width={72} height={72} decoding="async" />
                <CaseTag name={t.name} />
              </span>
              <span className="lb-words">
                <span className="lb-on">
                  {NAME[shop]} <span className="had-ad">Ad</span>
                </span>
                <span className="lb-name">{t.name}</span>
                <span className="had-price">{t.price ?? "See listings"}</span>
              </span>
              <span className="lb-go" aria-hidden="true">
                View
              </span>
            </a>
          </li>
        ))}
      </ul>
      <a href={all} target="_blank" rel={REL} className="had-btn lb-all" data-only={tiles && !tiles.length ? "" : undefined}>
        Shop {NAME[shop]}
      </a>
    </aside>
  );
}

const EbayWord = () => (
  <span className="lb-ebay-word">
    <i>e</i>
    <i>b</i>
    <i>a</i>
    <i>y</i>
  </span>
);
