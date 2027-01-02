import { DayBar } from "@/components/plans/DayBar";
import { heroTries, HomeStory } from "@/components/home/HomeStory";
import { SearchTries } from "@/components/home/SearchTries";
import { asiaAlternates } from "@/lib/asia/paths";
import { BrowseAds, HeroAd } from "@/components/home/HomeAds";
import { CompareTag } from "@/components/home/CompareTag";
import { HomeMoving } from "@/components/home/HomeMoving";
import { GiveawaySign } from "@/components/home/GiveawaySign";
import { LOGO_SRC } from "@/lib/logo-src";
import Link from "@/components/Link";
import { SITE } from "@/site.config";
import { SearchBox } from "@/components/SearchBox";
import { MarketChooser } from "@/components/ClientPrefs";
import { deals, storeDealsIn, type Deal, latestReleasedSet, meta, products, refCents, worthFeaturing, releaseSetOf } from "@/lib/data";
import { ago, money } from "@/lib/format";
import { LiveAgo } from "@/components/LiveAgo";
import { posts } from "@/lib/posts";
import { JsonLd } from "@/components/JsonLd";
import { ALSO_KNOWN_AS, SAME_AS, SITE_URL } from "@/lib/site";
import type { Metadata } from "next";
import type { SetInfo } from "@/lib/site-types";
import { homeTitle } from "@/lib/seo-title";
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
import { adSearch, cardAds, homeAds } from "@/lib/card-ads";
import { GameRows } from "@/components/GameRows";
import { gameViews } from "@/lib/game-hubs";
import { homeDescription } from "@/lib/site-copy";
import { rankBy, rankProducts } from "@/lib/home-demand";
import { heroGames } from "@/lib/hero-games";
import { ReturnCard } from "@/components/ReturnCard";
import { HomeLayoutBeacon } from "@/components/home/HomeLayoutBeacon";
import { HOME_LAYOUT, PREORDER_ROW_MIN } from "@/lib/home-layout";

// The homepage leads with "TCG Sealed Prices" and the kinds of product people search for (owner, 2027-01-01: "not just booster boxes ...
// booster packs, booster boxes, booster cases, the whole suite"). Each kind's own search belongs to its page (/sealed/<type>).
export function generateMetadata(): Metadata {
  const n = SITE.stores.length;
  // The name first, then what it is (2027-01-02): people search "tcgprices", and a younger site of the same name takes that search
  // (DECISIONS.md). Every other page keeps its own words first and the name last.
  const g = SITE.gameShort;
  const title = homeTitle([`${g} Sealed Prices: Booster Boxes, Packs & Cases`, `${g} Sealed Prices: Boxes, Packs & Cases`, `${g} Sealed Prices`]);
  return {
    title,
    description: homeDescription(gameViews().map((v) => v.line.short), n),
    alternates: { canonical: "/", ...asiaAlternates("/"), types: { "application/rss+xml": "/feed.xml" } },
    openGraph: { type: "website", siteName: SITE.name, url: "/", title: title.absolute },
  };
}

export const revalidate = 21600;

// The window's ways in to the product types, most wanted first: the first four that exist on this site are shown.
const TYPE_WAYS = ["booster-box", "case", "booster-pack", "starter-deck", "bundle", "elite-trainer-box", "tin", "collection"];

/** "4 Dec" from an ISO date, for a line that names more than one release. */
const shortDate = (iso: string | null) => (iso ? new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }) : "date to be announced");

/**
 * The home page (owner, 2026-12-28: "a lot more clean and usable … its own flagship"; DECISIONS.md): the shop window fills the first
 * screen (words, search, today's most-opened products falling onto one shelf, a display case each side), then the two shop-front ads, one
 * section of what is moving, the games, the guides, the page's in-content ad block and the questions. One idea a block, nothing said twice.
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
  // (lib/home-rank.ts, data/demand.json): the hero's shelf. Only products a store sells today.
  const inDemand = rankProducts(
    products().filter((p) => p.kind === "sealed" && p.sealedType !== "Insert" && worthFeaturing(p.id) && !releaseSetOf(p)?.upcoming),
  )
    .map(heroItem)
    .filter((i) => Object.keys(i.prices).length > 0);
  const hubs = sealedHubs();
  // Each set on pre-order (lib/sealed-hero.ts).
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
  const topAds = homeAds();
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
    { q: `What is ${SITE.name}?`, a: `${SITE.name} is a free ${SITE.game} sealed price comparison site. It compares prices for sealed ${SITE.gameShort} products (booster boxes, booster packs, booster cases, bundles, Elite Trainer Boxes, tins, decks and collections) across TCGplayer, eBay and ${storeCount} online game stores in the US, UK, Canada, Australia, Europe and Singapore, and updates them twice a day.` },
    { q: `Where is the cheapest place to buy ${SITE.gameShort} booster boxes, packs and cases?`, a: `It changes product by product. Search a set on ${SITE.name} to see every store's price for its booster box, packs, cases and decks, cheapest in-stock first, in your own currency, with a direct link to buy.` },
    { q: `How often are ${SITE.gameShort} prices updated?`, a: `Twice a day. TCGplayer prices and store listings are refreshed every 12 hours; the eBay row opens eBay's live listings for the product.` },
    { q: `Does ${SITE.name} list single cards?`, a: `Sealed product is the main job here. Single cards have their own section at ${SITE_URL}/singles, with TCGplayer's market price for each card.` },
    { q: `Is ${SITE.name} free?`, a: `Yes, completely, and you don't need an account. ${SITE.name} is paid for by affiliate commissions: when you buy through some links, the store may pay us a small fee at no cost to you.` },
  ];

  // The window's ways in: the pages most visitors want next. The games have a block of their own below.
  const games = gameViews();
  const ways: Way[] = [
    ...TYPE_WAYS.flatMap((slug): Way[] => {
      const h = hubs.find((x) => x.slug === slug);
      return h ? [{ href: `/sealed/${h.slug}`, label: h.label }] : [];
    }).slice(0, 4),
    { href: "/preorders", label: "Pre-orders" },
    { href: "/tools/deal-finder", label: "Deals" },
    { href: "/sets", label: "All sets" },
  ];

  // The latest sets: the newest released one first, then the ones on pre-order (soonest first), then the rest. Never a pre-order first.
  const newestSets = sealedSets().slice(0, 4);
  const upcomingSets = newestSets.filter((s) => isPreorder(s)).sort((a, b) => (a.releasedOn ?? "9999").localeCompare(b.releasedOn ?? "9999"));
  const releasedSets = newestSets.filter((s) => !isPreorder(s));
  const latestSets = [...releasedSets.slice(0, 1), ...upcomingSets, ...releasedSets.slice(1)];

  const shelves = heroShelves(inDemand);
  const preorderItems = hero.preorders.flatMap((s) => s.items);

  return (
    <div>
      <HomeLayoutBeacon layout={HOME_LAYOUT} />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Organization", "@id": `${SITE_URL}/#org`, name: SITE.name, alternateName: ALSO_KNOWN_AS, url: SITE_URL, logo: `${SITE_URL}${LOGO_SRC}`, ...(SAME_AS.length ? { sameAs: SAME_AS } : {}) }} />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", "@id": `${SITE_URL}/#website`, name: SITE.name, alternateName: ALSO_KNOWN_AS, url: `${SITE_URL}/`, publisher: { "@id": `${SITE_URL}/#org` } }} />
      {/* The products on this page, by their own URLs: the shelf and the newest set's sealed (SEO audit, 2026-11-03). */}
      {shelf.length + chase.length > 0 && (
        <JsonLd data={{ "@context": "https://schema.org", "@type": "ItemList", name: `${SITE.gameShort} sealed prices`, itemListElement: [...shelf, ...chase].map((p, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE_URL}/card/${p.slug}`, name: p.name })) }} />
      )}
      <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }} />

      {/* Boxing Day at the very top (owner, 2026-12-25: "the Boxing Day stuff, it should go at the top"); its ad tiles stay lower. */}
      {push && <MarketSlot slots={boxingSlots("band", "mb-6", "/boxing-day")} />}
      <ShopWindow className={push ? "" : "-mt-6"} shelves={<ShopShelves items={shelves} />} ad={<HeroAd pool={topAds} />} sign={<GiveawaySign />}>
        <CompareTag>Price comparison site · {storeCount.toLocaleString("en")} stores</CompareTag>
        <h1 className="shop-h1">{SITE.gameShort} Sealed Prices</h1>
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
          <SearchTries words={heroTries()} />
        </div>
        {/* The region row, phones only (owner, 2027-01-01): one line under the search, shop.css `region-strip`. */}
        <div className="region-strip">
          <MarketChooser bare />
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

      {/* The ads, straight under the hero (owner, 2026-12-28: "the very, very top"). */}
      <BrowseAds pool={topAds} tcgplayerUrl={adSearch().tcgplayerUrl} />

      {/* Our other flagship card sites, one thin row (owner, 2026-12-17; components/home/FlagshipSisters.tsx); not on phones. */}
      <FlagshipSisters className="mt-6 max-md:hidden" />

      {/* Boxes and cases W4 step 2: "Still looking at …?" for a returning visitor, from 2 Jan, bx-only (components/ReturnCard.tsx). */}
      <ReturnCard className="mt-6" />

      {/* A free day of Premium for coming back (owner, 2026-12-30; components/plans/DayBar.tsx): one slim row, as tall in every state. */}
      <DayBar place="home" className="pl-daily-home pl-daily-gap" />
      {/* ONE section of products (owner, 2026-12-28): movers, vanishing stock, price gaps, savings, drops and restocks. It replaced the
          boxes-and-cases row, today's top deals and the look inside Premium. */}
      <HomeMoving />

      {/* The games: the site sells every game, so picking one comes next. */}
      {games.length > 0 && <GameRows />}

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

      {/* The page's in-content ad block (owner, 2026-11-13): native, horizontal, under everything the visitor came for. */}
      {inlineReady(ads, undefined) && (
        <div className="mt-12 sm:mt-20">
          <InlineAds ads={ads} search={adSearch()} page="home" />
        </div>
      )}

      {/* What the site does, shown while the page scrolls: after the ads, the prices and the guides, which stay the page's
          main focus (owner, 2026-12-29). */}
      <HomeStory className="mt-16 sm:mt-20" />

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
