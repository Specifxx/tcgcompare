import { HomePeek } from "@/components/plans/HomePeek";
import { LOGO_SRC } from "@/lib/logo-src";
import Link from "@/components/Link";
import { SITE } from "@/site.config";
import { SearchBox } from "@/components/SearchBox";
import { MarketChooser } from "@/components/ClientPrefs";
import { DealGrid } from "@/components/ProductTile";
import { deals, storeDealsIn, type Deal, latestReleasedSet, meta, products, refCents, setById, worthFeaturing } from "@/lib/data";
import { ago, money } from "@/lib/format";
import { LiveAgo } from "@/components/LiveAgo";
import { posts } from "@/lib/posts";
import { JsonLd } from "@/components/JsonLd";
import { SAME_AS, SITE_URL } from "@/lib/site";
import type { Metadata } from "next";
import type { SetInfo } from "@/lib/site-types";
import { fitTitle } from "@/lib/seo-title";
import { featuredSealed, sealedHubs, sealedInSet, sealedSets } from "@/lib/hubs";
import { isPreorder, longDate, preorderPath } from "@/lib/preorders";
import { imageAt } from "@/lib/image";
import { heroItem, sealedHero } from "@/lib/sealed-hero";
import { SealedShelf } from "@/components/home/SealedShelf";
import { Row, ShopWindow, WaysIn, type Way } from "@/components/home/Store";
import { HomeGuides } from "@/components/home/HomeGuides";
import { AnswerLine } from "@/components/AnswerLine";
import { homeLine } from "@/lib/home-line";
import { ShopShelves } from "@/components/home/ShopShelves";
import { heroShelves } from "@/lib/hero-shelves";
import { FlagshipSisters } from "@/components/home/FlagshipSisters";
import { InlineAds } from "@/components/InlineAds";
import { BoxingDayDeals } from "@/components/BoxingDayDeals";
import { MarketSlot } from "@/components/MarketSlot";
import { MARKETS, type Market } from "@/lib/site-types";
import { boxingPush } from "@/lib/boxing-push";
import { inlineReady } from "@/lib/inline-ads";
import { Section } from "@/components/Section";
import { adSearch, cardAds } from "@/lib/card-ads";
import { GameRows } from "@/components/GameRows";
import { gameViews } from "@/lib/game-hubs";
import { homeDescription } from "@/lib/site-copy";
import { HOME_DEMAND, rankBy, rankProducts } from "@/lib/home-demand";
import { heroGames } from "@/lib/hero-games";
import { ReturnCard } from "@/components/ReturnCard";
import { HomeLayoutBeacon } from "@/components/home/HomeLayoutBeacon";
import { HOME_LAYOUT, mergeShopRow, PREORDER_ROW_MIN } from "@/lib/home-layout";

// The homepage leads with "<game> Booster Box Prices" (sealed only since 2026-11-06) and the number of stores compared.
export function generateMetadata(): Metadata {
  const n = SITE.stores.length;
  // Keyword first, brand last (SEO audit, 2026-11-03: a long game name pushed the brand off Cyberpunk's title). Every
  // candidate is tried with the brand before any is tried bare.
  const g = SITE.gameShort;
  const brand = ` | ${SITE.name}`;
  const title = fitTitle([`${g} Booster Box Prices — Compare ${n} Stores${brand}`, `${g} Booster Box Prices — ${n} Stores${brand}`, `${g} Booster Box Prices${brand}`, `${g} Booster Box Prices — Compare ${n} Stores`, `${g} Booster Box Prices`]);
  return {
    title,
    description: homeDescription(gameViews().map((v) => v.line.short), n),
    alternates: { canonical: "/", types: { "application/rss+xml": "/feed.xml" } },
    openGraph: { type: "website", siteName: SITE.name, url: "/", title: title.absolute },
  };
}

export const revalidate = 21600;

// The window's ways in to the product types, most wanted first: the first three that exist on this site are shown.
const TYPE_WAYS = ["booster-box", "tin", "structure-deck", "collection", "special-edition", "starter-deck", "booster-pack"];

/** "4 Dec" from an ISO date, for a line that names more than one release. */
const shortDate = (iso: string | null) => (iso ? new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }) : "date to be announced");

/**
 * The home page (owner, 2026-12-28: "a lot more clean and usable … its own flagship"; DECISIONS.md): the shop window fills the first
 * screen (words, search, today's most-opened products), then one shelf of what shoppers buy, the games, the guides, today's deals, a
 * look inside Premium, the page's one ad block and the questions. One idea a block, and nothing said twice.
 */
const MARKET_ADJ: Record<Market, string> = { US: "US", UK: "UK", CA: "Canadian", AU: "Australian", EU: "European", SG: "Singapore" };

export default function Home() {
  const m = meta();
  const latest = latestReleasedSet();
  // Sealed only (2026-11-06): the newest set's sealed products worth featuring.
  const chase = latest ? rankProducts(sealedInSet(latest.id).filter((p) => worthFeaturing(p.id))).slice(0, 12) : [];
  const shelf = featuredSealed(6);
  // MOST POPULAR FIRST (owner, 2026-11-20: "just have the most popular as the first … what shows on the homepage, and this should be
  // across all sites"): every released sealed product worth featuring (Inserts never), ordered by what visitors viewed and bought
  // (lib/home-rank.ts, data/demand.json), twelve of them, the shelf's first tab.
  // Drawn like the box shelf: each at its cheapest in-stock store, "From $x" (heroItem), only products a store sells today.
  const inDemand = rankProducts(
    products().filter((p) => p.kind === "sealed" && p.sealedType !== "Insert" && worthFeaturing(p.id) && !setById(p.setId)?.upcoming),
  )
    .map(heroItem)
    .filter((i) => Object.keys(i.prices).length > 0);
  const popular = inDemand.slice(0, 12);
  const hubs = sealedHubs();
  // The shelf's market-priced lists (lib/sealed-hero.ts): the newest boxes, then each set on pre-order.
  const hero = sealedHero();
  // Today's deals, one card a product (a product two stores discount keeps its bigger saving).
  const dealt = new Set<number>();
  // Most likely to earn first (owner, 2026-11-18; lib/home-rank.ts), the saving order breaking ties.
  const topDeals = rankBy(
    deals(24)
      .filter((d) => !dealt.has(d.p.id) && dealt.add(d.p.id)),
    (d) => d.p,
  ).slice(0, 8);
  const storeCount = SITE.stores.length;
  const line = homeLine();
  const ads = cardAds({ limit: 10 });
  // Boxing Day (24-26 Dec; owner, 2026-12-25: "more fancy and more ads"): the bold deals block under the hero.
  const push = boxingPush();
  const dealCount = push ? new Set(deals(Infinity).map((d) => d.p.id)).size : 0;
  // Every market its own band (owner, 2026-12-25: "the boxing day deals should also be region agnostic ... right now it says US for all
  // regions"): the US against TCGplayer's market price, every other market its stores 10%+ under its own median store price (storeDealsIn);
  // the visitor's market is shown (MarketSlot).
  const boxingBy: Partial<Record<Market, { deals: Deal[]; total: number; where?: { label: string; basis: "tcgplayer" | "median" } }>> = push
    ? Object.fromEntries(
        MARKETS.map((m) => {
          if (m === "US") return [m, { deals: topDeals, total: dealCount }];
          const all = storeDealsIn(m, Infinity);
          const asDeals: Deal[] = all.map((d) => ({ p: d.p, offer: d.offer, market: d.median, saving: d.saving }));
          return [m, { deals: rankBy(asDeals, (d) => d.p).slice(0, 8), total: new Set(all.map((d) => d.p.id)).size, where: { label: MARKET_ADJ[m], basis: "median" as const } }];
        }),
      )
    : {};
  const boxingSlots = (part: "band" | "ads", className: string, href?: string) =>
    Object.fromEntries(
      MARKETS.map((m) => {
        const b = boxingBy[m];
        return [m, push && b ? <BoxingDayDeals part={part} push={push} market={m} deals={b.deals} total={b.total} where={b.where} ads={ads} search={adSearch()} href={href} className={className} /> : null];
      }),
    );
  const faqs = [
    { q: `What is ${SITE.name}?`, a: `${SITE.name} is a free ${SITE.game} sealed price comparison site. It compares prices for every ${SITE.gameShort} booster box, pack, tin, structure deck and collection across TCGplayer, eBay and ${storeCount} online game stores in the US, UK, Canada, Australia, Europe and Singapore, and updates them twice a day.` },
    { q: `Where is the cheapest place to buy a ${SITE.gameShort} booster box?`, a: `It changes box by box. Search a set on ${SITE.name} to see every store's price for its booster box, cheapest in-stock first, in your own currency, with a direct link to buy.` },
    { q: `How often are ${SITE.gameShort} prices updated?`, a: `Twice a day. TCGplayer prices and store listings are refreshed every 12 hours; the eBay row opens eBay's live listings for the product.` },
    { q: `Does ${SITE.name} list single cards?`, a: `No. ${SITE.name} compares sealed product only: booster boxes, packs, tins, decks and collections, where store prices differ the most.` },
    { q: `Is ${SITE.name} free?`, a: `Yes, completely, and you don't need an account. ${SITE.name} is paid for by affiliate commissions: when you buy through some links, the store may pay us a small fee at no cost to you.` },
  ];

  // The window's ways in: the pages most visitors want next. The games have a block of their own below.
  const games = gameViews();
  const ways: Way[] = [
    ...TYPE_WAYS.flatMap((slug): Way[] => {
      const h = hubs.find((x) => x.slug === slug);
      return h ? [{ href: `/sealed/${h.slug}`, label: h.label }] : [];
    }).slice(0, 3),
    { href: "/preorders", label: "Pre-orders" },
    { href: "/tools/deal-finder", label: "Deals" },
    { href: "/sets", label: "All sets" },
  ];

  // The latest sets: the newest released one first, then the ones on pre-order (soonest first), then the rest. Never a pre-order first.
  const newestSets = sealedSets().slice(0, 4);
  const upcomingSets = newestSets.filter((s) => isPreorder(s)).sort((a, b) => (a.releasedOn ?? "9999").localeCompare(b.releasedOn ?? "9999"));
  const releasedSets = newestSets.filter((s) => !isPreorder(s));
  const latestSets = [...releasedSets.slice(0, 1), ...upcomingSets, ...releasedSets.slice(1)];

  const boxes = hubs.some((h) => h.slug === "booster-box");
  const shelves = heroShelves(inDemand);
  // The one product row: boxes and cases, then best sellers it lacks (lib/home-layout.ts).
  const shopRow = mergeShopRow(hero.featured, popular);
  const preorderItems = hero.preorders.flatMap((s) => s.items);

  return (
    <div>
      <HomeLayoutBeacon layout={HOME_LAYOUT} />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Organization", "@id": `${SITE_URL}/#org`, name: SITE.name, url: SITE_URL, logo: `${SITE_URL}${LOGO_SRC}`, ...(SAME_AS.length ? { sameAs: SAME_AS } : {}) }} />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", name: SITE.name, url: SITE_URL, publisher: { "@id": `${SITE_URL}/#org` } }} />
      {/* The products on this page, by their own URLs: the shelf and the newest set's sealed (SEO audit, 2026-11-03). */}
      {shelf.length + chase.length > 0 && (
        <JsonLd data={{ "@context": "https://schema.org", "@type": "ItemList", name: `${SITE.gameShort} booster box and sealed prices`, itemListElement: [...shelf, ...chase].map((p, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE_URL}/card/${p.slug}`, name: p.name })) }} />
      )}
      <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }} />

      {/* Boxing Day at the very top (owner, 2026-12-25: "the Boxing Day stuff, it should go at the top"); its ad tiles stay lower. */}
      {push && <MarketSlot slots={boxingSlots("band", "mb-6", "/boxing-day")} />}
      <ShopWindow className={push ? "" : "-mt-6"} shelves={<ShopShelves items={shelves} />}>
        <h1 className="shop-h1">{SITE.gameShort} Booster Box Prices</h1>
        {/* Prices first (2026-12-22, lib/home-line.ts): this is the page ChatGPT opens most, and it keeps about 200 characters from the h1. */}
        {line.US ? (
          <AnswerLine lines={line} lead="Every price. One look." tail="Every store we track is listed, paid or not." className="shop-sub" />
        ) : (
          <p className="shop-sub">
            Every price. One look. Buy {SITE.gameShort} sealed at the best price: today&rsquo;s prices from TCGplayer, eBay and {storeCount.toLocaleString("en")} stores, in your own currency. Every store we track is listed, paid or not.
          </p>
        )}
        <div className="shop-search">
          <SearchBox big />
        </div>
        <WaysIn links={ways} label="Popular pages" />
        <p className="shop-meta">
          {m ? (
            <>
              <span>
                <b>{products().length.toLocaleString("en")}</b> sealed products
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <b>{storeCount.toLocaleString("en")}</b> stores
              </span>
              <span aria-hidden="true">·</span>
              <span>
                updated <LiveAgo iso={m.updatedAt} initial={ago(m.updatedAt)} />
              </span>
            </>
          ) : (
            <span>Prices update daily</span>
          )}
        </p>
      </ShopWindow>

      {/* Boxes and cases W4 step 2: "Still looking at …?" for a returning visitor, from 2 Jan, bx-only (components/ReturnCard.tsx). */}
      <ReturnCard className="mt-6" />

      {/* ONE product row (owner, 2026-12-21: "lets do some cutting"): the most in-demand booster boxes and cases first (owner, 2026-12-18:
          "cases are important"), then the best sellers that row does not already show, never a product twice. */}
      {shopRow.length > 0 && (
        <Row id="boxes-h" title={boxes ? "The most in-demand booster boxes and cases" : "What shoppers are buying"} href={boxes ? "/sealed/booster-box" : "/sealed"} linkLabel={boxes ? "All booster boxes" : "All sealed"}>
          <SealedShelf items={shopRow} strip />
        </Row>
      )}

      {/* The games: the site sells every game, so picking one is the second thing on the page (the bar that repeated them is gone). */}
      {games.length > 0 && <GameRows />}
      {/* Our other flagship card sites, one thin row (owner, 2026-12-17; components/home/FlagshipSisters.tsx); not on phones. */}
      <FlagshipSisters className="mt-6 max-md:hidden" />

      {/* Guides and price analysis, high on the page (owner, 2026-12-20: "very easily accessible"). */}
      <HomeGuides />

      {/* A pre-order row with fewer than three products is left out (owner, 2026-12-21): the window's note and the strip under the
          header already link the release on pre-order. */}
      {preorderItems.length >= PREORDER_ROW_MIN && (
        <Row id="pre-h" title={`${SITE.gameShort} sets open for pre-order`} href="/preorders" linkLabel="All pre-orders">
          <SealedShelf items={preorderItems} sub={hero.preorders.map((s) => `${s.name} is out ${shortDate(s.releasesOn)}`).join(", ")} strip />
        </Row>
      )}

      {push && <MarketSlot slots={boxingSlots("ads", "mt-8")} />}
      {topDeals.length > 0 && (
        <Row id="deals-h" title="Today's top deals" href="/tools/deal-finder" linkLabel="All deals" note="In-stock listings below TCGplayer market, refreshed daily.">
          <DealGrid items={topDeals} strip />
        </Row>
      )}

      {/* The look inside Premium (owner, 2026-12-25: "premium features … locked behind an opacity screen"). */}
      <div className="mt-12 sm:mt-20">
        <HomePeek />
      </div>

      {/* With many games the game list is the second block; one game shows its latest sets. */}
      {games.length === 0 && latestSets.length > 0 && (
        <Section title="Latest sets" href="/sets" linkLabel="All sets" className="mt-16 sm:mt-20">
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {latestSets.map((s) => (
              <li key={s.id} className="flex">
                <SetTile s={s} />
              </li>
            ))}
          </ul>
        </Section>
      )}

      {/* The page's one ad block (owner, 2026-11-13): native, horizontal, under everything the visitor came for; never in the hero. */}
      {inlineReady(ads, undefined) && (
        <div className="mt-12 sm:mt-20">
          <InlineAds ads={ads} search={adSearch()} page="home" />
        </div>
      )}

      <section className="shop-row max-w-3xl" aria-labelledby="faq-h">
        <h2 id="faq-h" className="shop-row-title mb-2">
          Frequently asked questions
        </h2>
        {faqs.map((f) => (
          <details key={f.q} className="faq">
            <summary>{f.q}</summary>
            <p>{f.a}</p>
          </details>
        ))}
      </section>
      <p className="sr-only">{products().length} products tracked</p>
    </div>
  );
}

/**
 * A latest set, as one tile: its booster box (or its first sealed product with a photo) on a plate, its name and release date, and
 * what its headline product costs today (TCGplayer market). The whole tile is the link to the set's page, which lists every product.
 */
function SetTile({ s }: { s: SetInfo }) {
  const sealed = sealedInSet(s.id);
  const lead = sealed.find((p) => refCents(p.id) != null) ?? null;
  const art = imageAt(sealed.find((p) => p.image)?.image, "200w");
  return (
    <Link href={`/sets/${s.slug}`} className="set-tile group">
      {art ? (
        <span className="set-tile-art plate">
          <img src={art} alt={`${s.name} sealed product`} width={48} height={48} className="h-full w-full object-contain p-1" loading="lazy" decoding="async" />
        </span>
      ) : (
        <span className="set-tile-art bg-brand-soft font-display text-lg font-bold text-brand-strong">{s.name.slice(0, 1)}</span>
      )}
      <span className="min-w-0">
        <span className="block truncate font-display text-base font-bold leading-tight transition-colors group-hover:text-brand">{s.name}</span>
        <span className="mt-0.5 block truncate text-xs text-faint">
          {isPreorder(s) ? "Releases" : "Released"} {longDate(s.releasedOn)}
        </span>
        {/* The price and what it is never give way: on a narrow tile the product type shortens, not the figure. */}
        <span className="mt-1 flex items-baseline gap-1.5 text-sm text-muted">
          {lead ? (
            <>
              <span className="min-w-0 truncate">{lead.sealedType ?? "Sealed"}</span>
              <b className="tabular shrink-0 font-semibold text-ink">{money(refCents(lead.id))}</b>
              <span className="shrink-0">market</span>
            </>
          ) : (
            <span className="min-w-0 truncate">{`${sealed.length} sealed product${sealed.length === 1 ? "" : "s"}`}</span>
          )}
        </span>
      </span>
    </Link>
  );
}
