import type { Metadata } from "next";
import { SITE } from "@/site.config";
import { abs, canon } from "@/lib/site";
import { byValue, deals, products, summaryOf } from "@/lib/data";
import { rankProducts } from "@/lib/home-demand";
import { gameViews } from "@/lib/game-hubs";
import { SEALED_ORDER as ORDER, SEALED_PLURAL as PLURAL, sealedHref } from "@/lib/hubs";
import { fitTitle } from "@/lib/seo-title";
import { JsonLd } from "@/components/JsonLd";
import Link from "@/components/Link";
import { DealGrid, TileGrid } from "@/components/ProductTile";
import { InlineAds } from "@/components/InlineAds";
import { AnswerLine } from "@/components/AnswerLine";
import { homeLine } from "@/lib/home-line";
import { adSearch, cardAds } from "@/lib/card-ads";

export const revalidate = 86400; // data only changes with a release (DECISIONS.md, "Vercel cost")

// Written from today's data (lib/hub-snippet.ts): the cross-game head page. No per-game
// compare page lives here: each game has its own compare site, and a second "compare
// Pokemon card prices" on tcgprices.app would split the empire's own ranking.
export function generateMetadata(): Metadata {
  const sealed = products().filter((p) => p.kind === "sealed");
  const games = gameViews().length;
  const title = fitTitle([
    `Compare Trading Card Game Prices: ${games} Card Games`,
    `Compare TCG Prices: ${games} Card Games`,
    "Compare TCG Prices",
  ]);
  return {
    title,
    description: `Compare ${sealed.length.toLocaleString("en-US")} sealed products from ${games} card games across ${SITE.stores.length.toLocaleString("en-US")} stores and TCGplayer: booster boxes, cases, ETBs, decks and pre-orders, updated twice a day.`,
    ...canon("/compare-trading-card-game-prices"),
    openGraph: { ...canon("/compare-trading-card-game-prices").openGraph, title: title.absolute },
  };
}

const FAQ: [string, string][] = [
  [
    "Where is the cheapest place to buy a booster box?",
    "It depends on the game and the box: a different store is cheapest for different products, and prices move every day. We compare every store's own price for the same sealed product across every card game and show the cheapest in-stock store first, beside the TCGplayer market price.",
  ],
  [
    "Which card games do you compare?",
    "Every card game with sealed product on the site today, listed by game below: Magic, Pokémon, One Piece, Yu-Gi-Oh!, Riftbound, Lorcana and more. A game stays listed only while it has sealed product to compare.",
  ],
  [
    "Is this page for singles?",
    "No. Everything on this page is sealed product: booster boxes, cases, ETBs, decks, tins and pre-orders. Singles are a different market, with their own prices per card and condition.",
  ],
  [
    "What does the market price mean?",
    "The TCGplayer market price is the reference price a product trades at. A store price under market is a deal: the deals below are store prices at least 8% under market, never an eBay listing passed off as a store price.",
  ],
  [
    "Do the prices include shipping?",
    "No. Each price is the store's listed price; shipping differs by store, so check the checkout before you buy.",
  ],
  [
    "How often are prices updated?",
    "Twice a day, from the stores themselves and TCGplayer. A price you see here is the latest read, not a stale listing.",
  ],
];

export default function CompareTradingCardGamePrices() {
  const sealed = products().filter((p) => p.kind === "sealed" && p.sealedType !== "Insert");
  const games = gameViews().length;
  const popular = rankProducts(sealed).slice(0, 10);
  const topDeals = deals(10);
  const pricey = byValue(sealed.filter((p) => summaryOf(p.id).inStockSources > 0)).slice(0, 10);
  const byGame = [...gameViews()].sort((a, b) => b.sealed - a.sealed);
  const groups = ORDER.map((t) => ({ t, items: byValue(sealed.filter((p) => p.sealedType === t)) })).filter((g) => g.items.length);
  return (
    <div className="flex flex-col gap-12 sm:gap-16">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Most popular sealed trading card game products",
          numberOfItems: popular.length,
          itemListElement: popular.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.name, url: abs(`/card/${p.slug}`) })),
        }}
      />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }} />
      <header>
        <h1 className="font-display text-3xl font-bold tracking-tight sm:text-5xl">Compare trading card game prices</h1>
        <AnswerLine lines={homeLine()} className="mt-3 max-w-3xl text-muted" />
        <p className="mt-2 text-sm text-muted">
          {sealed.length.toLocaleString("en-US")} sealed products from {games} card games across {SITE.stores.length.toLocaleString("en-US")} stores and TCGplayer,
          updated twice a day. Every price is a store&apos;s own.
        </p>
      </header>

      <section className="home-shelf">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
          <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Most popular sealed right now</h2>
        </div>
        <TileGrid items={popular} />
      </section>

      {topDeals.length > 0 && (
        <section className="home-shelf">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
            <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Best deals today</h2>
            <span className="shrink-0 text-sm text-muted">Store prices at least 8% under TCGplayer market</span>
          </div>
          <DealGrid items={topDeals} />
        </section>
      )}

      {pricey.length > 0 && (
        <section className="home-shelf">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
            <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Highest-priced sealed in stock</h2>
          </div>
          <TileGrid items={pricey} />
        </section>
      )}

      <section className="home-shelf">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
          <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Compare by game</h2>
          <Link href="/games" className="shrink-0 text-sm font-semibold text-muted transition-colors hover:text-ink">
            All {games} games →
          </Link>
        </div>
        <nav aria-label="Card games" className="mt-5">
          <ul className="scroller -mx-4 scroll-px-4 gap-2 px-4 sm:mx-0 sm:px-0">
            {byGame.map((v) => (
              <li key={v.line.id}>
                <Link href={`/games/${v.line.slug}`} className="chip min-h-10 whitespace-nowrap">
                  {v.line.name} <span className="tabular text-xs text-faint">{v.sealed}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </section>

      <section className="home-shelf">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
          <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Compare by product type</h2>
          <Link href="/sealed" className="shrink-0 text-sm font-semibold text-muted transition-colors hover:text-ink">
            All sealed →
          </Link>
        </div>
        <nav aria-label="Product types" className="mt-5">
          <ul className="scroller -mx-4 scroll-px-4 gap-2 px-4 sm:mx-0 sm:px-0">
            {groups
              .filter((g) => sealedHref(g.t))
              .map((g) => (
                <li key={g.t}>
                  <Link href={sealedHref(g.t)!} className="chip min-h-10 whitespace-nowrap">
                    {PLURAL[g.t] ?? g.t} <span className="tabular text-xs text-faint">{g.items.length}</span>
                  </Link>
                </li>
              ))}
          </ul>
        </nav>
      </section>

      <section aria-labelledby="one-game">
        <h2 id="one-game" className="mb-3 text-xl font-bold">Compare one game at a time</h2>
        <p className="max-w-3xl text-sm leading-relaxed text-muted">
          Pokémon is the biggest sealed market here. If you only play Pokémon,{" "}
          <a href="https://dexcompare.io/us/compare-pokemon-card-prices" rel="nofollow" className="font-semibold text-ink underline underline-offset-4 hover:text-ink">
            DexCompare compares Pokémon sealed prices alone
          </a>
          , game by game. Each game also has its own dedicated compare site in the Compare Empire family: see Our sites in the footer.
        </p>
      </section>

      <section aria-labelledby="quick-answers">
        <h2 id="quick-answers" className="mb-3 text-xl font-bold">Quick answers</h2>
        <dl className="flex max-w-3xl flex-col gap-4">
          {FAQ.map(([q, a]) => (
            <div key={q}>
              <dt className="font-semibold">{q}</dt>
              <dd className="mt-1 text-muted">{a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <InlineAds ads={cardAds({ kind: "sealed", limit: 10 })} search={adSearch()} page="compare-trading-card-game-prices" />
    </div>
  );
}
