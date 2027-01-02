import { PremiumLine } from "@/components/plans/PremiumLine";
import { asiaAlternates } from "@/lib/asia/paths";
import { windowPoints } from "@/lib/history-access";
import { freeLows, recordedByMarket } from "@/lib/history-chart";
import { SetOption } from "@/components/SetOption";
import { setOptions } from "@/lib/set-option";
import type { Metadata } from "next";
import { DiscordCta } from "@/components/DiscordCta";
import { ExtensionCta } from "@/components/ExtensionCta";
import Link from "@/components/Link";
import { Fragment } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import { retiredCardTarget } from "@/lib/card-redirects";
import { culledEntry, culledRedirect } from "@/lib/culled";
import { gameHubOfLine, gameHubOfSet, storeLowsOf, historyThrough, releaseSetOf } from "@/lib/data";
import { SITE } from "@/site.config";
import { relatedPicks } from "@/lib/related-picks";
import { byValue, summaryOf, historyOf, indexSignals, looseSingleSetId, meta, priceOf, productBySlug, productsInSet, refCents, setById, setBySlug } from "@/lib/data";
import { imageAt } from "@/lib/image";
import { money, pct } from "@/lib/format";
import { buyerRead } from "@/lib/buyer-read";
import { sourceNameServer } from "@/lib/sources";
import { MARKETS, MARKET_LABEL, type Market, type Offer } from "@/lib/site-types";
import { shortName } from "@/lib/names";
import { ebayQueryOf, lineOfSet, tcgplayerSlugOf } from "@/lib/lines";
import { isPreorder, longDate } from "@/lib/preorders";
import { ownRelease } from "@/lib/product-releases";
import { ebayQueryFor, jsonLdOffers, orderable, productOffers, storeCounts } from "@/lib/product-page";
import { QuickEbayAds, QuickTcgAds } from "@/components/CardAds";
import { PriceTable } from "@/components/PriceTable";
import { VaultOwn } from "@/components/vault/VaultOwn";
import { PriceAlert } from "@/components/PriceAlert";
import { KeepUpStrip } from "@/components/KeepUpStrip";
import { XpSeen, XpShow } from "@/components/Xp";
import { WatchPrice } from "@/components/WatchPrice";
import { SeenPrice } from "@/components/SinceLastVisit";
import { lowestByMarket } from "@/lib/alert-feed";
import { CheckedAgo } from "@/components/CardBuy";
import { PriceHistory } from "@/components/PriceHistory";
import { TileGrid } from "@/components/ProductTile";
import { ChaseCards } from "@/components/ChaseCards";
import { JsonLd } from "@/components/JsonLd";
import { AdSlot } from "@/components/AdSlot";
import { InlineAds } from "@/components/InlineAds";
import { PageRailAds } from "@/components/PhoneTcgAds";
import { quickAds, adSearch, cardAds, pageAds } from "@/lib/card-ads";
import { amazonSearchUrls, goHref } from "@/lib/affiliate";
import { TcgplayerCyberBanner } from "@/components/TcgplayerCyberBanner";
import { cyberBannerState } from "@/lib/tcgplayer-cyber";
import { amazonCarries, amazonCells } from "@/lib/amazon-live";
import { abs } from "@/lib/site";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ShareButton } from "@/components/ShareButton";
import { attrHref, rarityHref, sealedHref } from "@/lib/hubs";
import { packOfBox } from "@/lib/packs";

import { cardTitleCandidates, fitTitle } from "@/lib/seo-title";
import { namesGame, productTitleLadder, productSetDetail } from "@/lib/game-seo";
import { priceValidUntil, productListing } from "@/lib/indexing";
import { robotsFor } from "@/lib/robots-meta";
import { gtinLabel, gtinLd } from "@/lib/gtin";
import { storeCheckedMap } from "@/lib/store-checked";
import { shippedOffers } from "@/lib/store-shipping";
import { buyTiming } from "@/lib/buy-timing";
import { productDescription, productStoreQuote } from "@/lib/hub-snippet";
import { byMarket, dayOf, productAnswer } from "@/lib/answer-lines";
import { AnswerLine } from "@/components/AnswerLine";
import { caseFor } from "@/lib/case-link";
import { boxesInCase, perBoxCents } from "@/lib/case-boxes";
import { CaseLine } from "@/components/CaseLine";
import { sealedTier } from "@/lib/sealed-rank";
import { RememberSealed } from "@/components/ReturnCard";
import { goodPricePath } from "@/lib/good-price";

export const dynamic = "force-dynamic"; // one CDN copy per URL (next.config.js CDN_PAGES), never ISR

// The global TCGplayer reference stays in USD when shoppers switch markets.
function marketPrice(cents: number | null | undefined) {
  return cents == null ? money(cents) : `US${money(cents)}`;
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const p = productBySlug(params.slug);
  if (!p) return {};
  const set = setById(p.setId);
  const rel = releaseSetOf(p); // the set with this product's own release day (lib/product-releases.ts)
  const ref = refCents(p.id);
  const name = shortName(p.name);
  // Sealed: the game's own words lead ("One Piece The Dominance of God Booster Box (OP18) Price", lib/game-seo.ts,
  // DECISIONS.md 2026-11-18); a card keeps "<card> <number> Price — <game> <set>". Stepped down to fit 60 characters.
  const title = fitTitle(p.kind === "sealed" ? productTitleLadder(name, set ?? null) : cardTitleCandidates(name, p.number, set?.name ?? null, false)).absolute;
  const offers = productOffers(priceOf(p.id).offers, !!rel && isPreorder(rel));
  const game = set ? lineOfSet(set) : null;
  const lead = set && game && !namesGame(name, game) ? `${game.seo?.name ?? game.short} ${name}` : name;
  const setPart = [set ? productSetDetail(lead, set) : SITE.gameShort, p.number, p.rarity].filter(Boolean).join(", ");
  const description = productDescription({ lead, setPart, ref, offers, storeName: (o) => sourceNameServer(o as Offer) });
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `/card/${p.slug}`, ...asiaAlternates(`/card/${p.slug}`) },
    // Pack inserts (worth cents, DECISIONS.md 2026-10-28) and cards with no
    // price and no listing at all (lib/indexing.ts) stay out of the index; a sister site's game stays out of Google's alone.
    ...robotsFor(productListing(p, indexSignals(p), set)),
    // The image is ./opengraph-image.tsx: the card and its real price gap (lib/share.ts).
    openGraph: { type: "website", siteName: SITE.name, url: `/card/${p.slug}`, title, description },
    twitter: { card: "summary_large_image" },
  };
}

export default function CardPage({ params }: { params: { slug: string } }) {
  const p = productBySlug(params.slug);
  if (!p) {
    // A single card from before the site went sealed-only: a permanent redirect to its set (lib/card-redirects.ts).
    const to = retiredCardTarget(params.slug, (s) => (setBySlug(s)?.productCount ?? 0) > 0);
    if (to) permanentRedirect(to);
    // A product the sealed focus dropped (lib/import/focus.ts): its set, or its game when the set is empty too.
    const culled = culledEntry(params.slug);
    if (culled) permanentRedirect(culledRedirect(culled, (s) => (setBySlug(s)?.productCount ?? 0) > 0, gameHubOfLine, gameHubOfSet));
    // A single that TCGplayer filed as sealed (lib/data.ts isLooseSingle): its set, or the sealed hub.
    const loose = looseSingleSetId(params.slug);
    if (loose != null) {
      const set = setById(loose);
      permanentRedirect(set && set.productCount > 0 ? `/sets/${set.slug}` : gameHubOfSet(set?.slug ?? ""));
    }
    notFound();
  }
  const set = setById(p.setId);
  const rel = releaseSetOf(p); // the set with this product's own release day (lib/product-releases.ts)
  const entry = priceOf(p.id);
  const e = { ...entry, offers: productOffers(entry.offers, !!rel && isPreorder(rel)) };
  const ref = refCents(p.id);
  const m = meta();
  const series = historyOf(p);
  const name = shortName(p.name);
  // The game's own words lead the eBay search unless the product's name already says the whole phrase (lib/product-page.ts).
  const ebayQuery = ebayQueryFor(name, ebayQueryOf(set));
  const pack = p.kind === "sealed" ? packOfBox(p, productsInSet(p.setId)) : null;
  const packCents = pack ? refCents(pack.id) : null;
  // The same set's case (lib/case-link.ts, 2026-12-17): a box, ETB or bundle page links its case when one is priced or in stock.
  const sameSetCase = p.kind === "sealed" ? caseFor(p, productsInSet(p.setId), (id) => (refCents(id) ?? 0) > 0 || summaryOf(id).inStockSources > 0) : null;
  const caseCents = sameSetCase ? refCents(sameSetCase.id) : null;
  const caseBoxes = sameSetCase ? boxesInCase(sameSetCase, lineOfSet(set)) : null;
  const siblings = byValue(productsInSet(p.setId).filter((x) => x.kind === p.kind));
  const related = relatedPicks(
    siblings,
    p.id,
    (id) => summaryOf(id).inStockSources > 0,
  );
  const options = setOptions(p, e.offers, siblings, id => summaryOf(id).best, !!set?.upcoming);
  // In-stock US-dollar offers, never eBay or Amazon: no structured data carries an eBay price (2026-11-14).
  const usOffers = jsonLdOffers(e.offers);
  const read = buyerRead({
    name,
    sealedType: p.kind === "sealed" ? p.sealedType : null,
    refCents: ref,
    tcgLowCents: Object.values(e.tcg).map((t) => t.low).filter((c): c is number => c != null).sort((x, y) => x - y)[0] ?? null,
    history: series,
    today: historyThrough(),
    offers: e.offers,
    storeName: (o) => sourceNameServer(o as Offer),
    set: set && rel ? { name: set.name, releasedOn: rel.releasedOn, upcoming: isPreorder(rel), own: ownRelease(p.id) != null } : null,
    siblings: p.kind === "sealed" ? productsInSet(p.setId).filter((x) => x.id !== p.id && x.kind === "sealed").map((x) => ({ name: shortName(x.name), sealedType: x.sealedType, refCents: refCents(x.id) })) : [],
    money,
    marketOrder: MARKETS,
    ebayPrices: true, // eBay prices from this site's own pass (owner, 2026-12-09; src/lib/ebay-prices.ts)
    marketName: (mk) => (mk === "US" || mk === "UK" ? `the ${MARKET_LABEL[mk as Market]}` : MARKET_LABEL[mk as Market] ?? String(mk)),
  });
  // Sealed only: the markets' tagged searches, upgraded to the item's own page and this build's price where the API found them.
  // When each store's price was read (owner's UX review, P0 2): the row says "Checked 3 hours ago".
  const checked = storeCheckedMap(m, SITE.stores, e.offers.map((o) => o.source));
  // The choice the page helps with (owner, 2026-11-30, after Google's core update): where to buy it now, and whether now is a good time.
  const { available: storesOpen, preorders: storesPre } = storeCounts(e.offers);
  // The stores' measured shipping: the best price up top and the table read the same rows, so they always agree.
  const shipped = shippedOffers(e.offers);
  // The two listing blocks need this product's own eBay and TCGplayer rows only: the whole list again cost each page about 50 KB.
  const adProduct = { id: p.id, name, img: p.image ? imageAt(p.image, "400w") : null, offers: e.offers.filter((o) => o.source === "ebay" || o.source === "tcgplayer") };
  const ads = quickAds(p);
  const quote = productStoreQuote(e.offers);
  const usLow = quote?.preorder ? null : quote;
  const timing = buyTiming({ heading: name, series: storeLowsOf(p).US ?? [], today: historyThrough(), now: usLow ? { cents: usLow.cents } : null, money: (c) => money(c) });
  const amazon = p.kind === "sealed" && amazonCarries(p) ? amazonCells(p.id, amazonSearchUrls(`${SITE.game} ${name}`)) : null;
  return (
    <article className="flex flex-col gap-3 sm:gap-8">
      {/* Boxes and cases W4 step 2: a sealed product is remembered in this browser for the return card (lib/bx-last.ts). */}
      {p.kind === "sealed" && <RememberSealed slug={p.slug} name={name} href={`/card/${p.slug}`} img={p.image ? imageAt(p.image, "200w") : null} />}
      {/* Product markup only when a real in-stock US offer backs it (2026-11-04,
          DECISIONS.md): Google treats a Product with none of offers, review or
          aggregateRating as an error, so a card with only a reference price
          emits no Product rather than an invalid one. */}
      {usOffers.length > 0 && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "Product",
            name: p.name,
            image: p.image ? imageAt(p.image, "in_1000x1000") : undefined,
            sku: String(p.id),
            productID: `tcgplayer:${p.id}`,
            ...gtinLd(p.upc),
            brand: { "@type": "Brand", name: (set ? lineOfSet(set)?.name : null) ?? SITE.game },
            category: p.kind === "card" ? "Trading card" : "Sealed trading card product",
            url: abs(`/card/${p.slug}`),
            offers: {
              "@type": "AggregateOffer",
              priceCurrency: "USD",
              lowPrice: (Math.min(...usOffers.map((o) => o.cents)) / 100).toFixed(2),
              highPrice: (Math.max(...usOffers.map((o) => o.cents)) / 100).toFixed(2),
              offerCount: usOffers.length,
              availability: usOffers[0]?.preorder ? "https://schema.org/PreOrder" : "https://schema.org/InStock",
              priceValidUntil: priceValidUntil(),
            },
          }}
        />
      )}
      {/* Game, then set, then product (Cardmarket's hierarchy, DECISIONS.md 2026-11-18): each crumb is a real hub. */}
      <Breadcrumbs items={[(set && lineOfSet(set)) ? { name: lineOfSet(set)!.short, href: `/games/${lineOfSet(set)!.slug}` } : { name: "Sealed", href: "/sealed" }, ...(set ? [{ name: set.name, href: `/sets/${set.slug}` }] : []), { name }]} />
      {/* The product page's own frame (styles/shop.css `.pp`; DECISIONS.md, 2026-12-30), in the quick view's order. Left: the photo, the name
          and what to do with it, TCGplayer's listings, the alert, the facts. Right: eBay's listings, the price history, every price, then the
          read. On a phone the two columns are one list (`.pp-o*`). No best-price box (owner). */}
      <PageRailAds {...pageAds({ setId: p.setId, skip: p.id })} />
      <div className="pp" data-item-page="">
        <div className="pp-side">
          {/* A div, not a header element: programs that turn a page into text for an assistant often drop a page's headers whole. */}
          <div className="pp-o1 pp-head" data-item="head">
            {p.image && <div className="pp-photo"><img src={imageAt(p.image, "400w")!} alt={`${name} ${SITE.gameShort} card`} width={400} height={400} /></div>}
            <div className="min-w-0">
              <h1 className="pp-title">{name} {p.number && <span className="text-muted">{p.number}</span>} price</h1>
            {/* One quotable sentence, straight after the name (GEO, Bill 18 Dec 2026; the first line since 22 Dec, lib/answer-lines.ts):
                price, store, the day and who checked. */}
            <AnswerLine lines={byMarket((mk) => productAnswer({ name, upcoming: !!rel && isPreorder(rel), offers: e.offers, day: dayOf(m?.updatedAt), dayRead: (o) => dayOf(checked[o.source]) }, mk))} className="mt-3 text-sm" />
              <a href="#prices" className="link mt-2 inline-flex min-h-8 items-center text-sm font-semibold">See every store&rsquo;s price&nbsp;<span aria-hidden="true">↓</span></a>
            </div>
          </div>
          <div className="pp-o2" data-item="tcg"><QuickTcgAds page product={adProduct} ads={ads} search={adSearch(set?.name, set).tcgplayerUrl} /></div>
          <div className="pp-o5 min-w-0" data-item="actions">
            <dl className="pp-nums">
              <div>
                <dt>TCGplayer market</dt>
                <dd className="pp-num">{marketPrice(ref)}</dd>
                <dd className="pp-num-note">7d <span className={(e.change7d ?? 0) >= 0 ? "text-up" : "text-down"}>{pct(e.change7d)}</span> · 30d <span className={(e.change30d ?? 0) >= 0 ? "text-up" : "text-down"}>{pct(e.change30d)}</span></dd>
              </div>
              {pack && packCents != null && (
                <div className="hidden sm:block">
                  <dt>Single pack</dt>
                  <dd className="pp-num">{marketPrice(packCents)}</dd>
                  <dd className="pp-num-note"><Link className="link" href={`/card/${pack.slug}`}>compare single pack prices</Link></dd>
                </div>
              )}
            </dl>
            {/* One short row of actions (Fiverr usability review, 2026-11-25: "a lot of the buttons have a lot of text"). */}
            <div className="pp-acts">
              {/* The watch A/B's button (frozen until 2 Dec) sits in the same row; opened, its form takes the full width. */}
              {SITE.priceAlerts && (
                <div className="[&>button]:mt-0 has-[form]:basis-full">
                  <WatchPrice site={SITE.key} productId={p.id} prices={lowestByMarket(e.offers)} />
                </div>
              )}
              <VaultOwn id={p.id} name={`${name}${p.number ? ` ${p.number}` : ""}`} href={`/card/${p.slug}`} image={p.image ? imageAt(p.image, "200w") : null} prices={lowestByMarket(e.offers)} hint={false} />
              <ShareButton path={`/card/${p.slug}`} name={`${name}${p.number ? ` ${p.number}` : ""}`} medium={p.kind === "sealed" ? "sealed" : "card"} offers={e.offers} image={imageAt(p.image, "400w")} refUsd={ref} compact />
            </div>
            {Object.keys(e.tcg).length > 1 && (
              <p className="mt-2 flex flex-wrap gap-2 text-xs">
                {Object.entries(e.tcg).map(([k, v]) => (
                  <span key={k} className="tag">{k}: {marketPrice(v.market ?? v.mid ?? v.low)}</span>
                ))}
              </p>
            )}
            {SITE.priceAlerts && <SeenPrice productId={p.id} prices={lowestByMarket(e.offers)} />}
          </div>
          {/* The alert: after the price history on a phone, under the photo on a desktop. */}
          <div className="pp-o7 min-w-0">
            {SITE.priceAlerts && <PriceAlert site={SITE.key} productId={p.id} prices={lowestByMarket(e.offers)} />}
            {/* The test kit's t1 (lib/xp.ts, retention, 5-19 Dec): the weekly price drops email under the alert, for half of the visitors. */}
            {SITE.priceAlerts && (
              <>
                <XpShow id="t1" arm="on">
                  <KeepUpStrip site={SITE.key} siteName={SITE.name} placement="card" className="mt-4" buttonClassName="btn-primary" />
                </XpShow>
                <XpSeen id="t1" />
              </>
            )}
            {/* TCGplayer's Cyber Weekend banner (lib/tcgplayer-cyber.ts): under the price table, 22 Nov to 1 Dec, labelled Ad. */}
            <TcgplayerCyberBanner
              href={goHref(
                { url: `https://www.tcgplayer.com/search/${tcgplayerSlugOf(set)}/product?productLineName=${tcgplayerSlugOf(set)}&q=${encodeURIComponent(name)}&ProductTypeName=Sealed+Products`, source: "tcgplayer", market: "US" },
                p.id,
                "cyber_banner",
              )}
              at={Date.now()}
              className="mt-4"
            />
          </div>
          <section className="pp-o9">
            <h2 id="facts" className="sec-h2 scroll-mt-28">Product facts</h2>
          <dl className="facts">
            {set && (<><dt className="text-muted">Set</dt><dd><Link className="link" href={`/sets/${set.slug}`}>{set.name}</Link></dd></>)}
            {ownRelease(p.id) && (<><dt className="text-muted">Release date</dt><dd>{longDate(ownRelease(p.id))}</dd></>)}
            {p.number && (<><dt className="text-muted">Number</dt><dd>{p.number}</dd></>)}
            {p.rarity && (<><dt className="text-muted">Rarity</dt><dd>{rarityHref(p.rarity) ? <Link className="link" href={rarityHref(p.rarity)!}>{p.rarity}</Link> : p.rarity}</dd></>)}
            {p.upc && (<><dt className="text-muted">{gtinLabel(p.upc)} barcode</dt><dd className="tabular-nums">{p.upc}</dd></>)}
            <dt className="text-muted">TCGplayer ID</dt><dd className="tabular-nums">{p.id}</dd>
            {p.sealedType && (<><dt className="text-muted">Type</dt><dd>{sealedHref(p.sealedType) ? <Link className="link" href={sealedHref(p.sealedType)!}>{p.sealedType}</Link> : p.sealedType}</dd></>)}
            {Object.entries(p.attrs).slice(0, 8).map(([k, v]) => { const hubs = attrHref(k, v); return (<Fragment key={k}><dt className="text-muted">{k.replace(/([a-z])([A-Z])/g, "$1 $2")}</dt><dd>{hubs ? hubs.map((l, i) => <Fragment key={l.label}>{i > 0 ? ", " : ""}{l.href ? <Link className="link" href={l.href}>{l.label}</Link> : l.label}</Fragment>) : v}</dd></Fragment>); })}
          </dl>
          </section>
          <div className="pp-o10">
            <DiscordCta href={SITE.discordInviteRoomBox ?? SITE.discordInvite} game={lineOfSet(set)} />
            {/* Page budget rule 4 (one promo per page; Noor, 22 Nov): the extension card waits until the Cyber banner has gone. */}
            {cyberBannerState(Date.now()) === "off" && <ExtensionCta className="mt-4" from="card" />}
          </div>
        </div>
        <div className="pp-main">
          <div className="pp-o3" data-item="ebay"><QuickEbayAds page product={adProduct} ads={ads} query={ebayQuery} /></div>
          <section id="history" className="pp-o4 scroll-mt-28">
            <h2 className="sec-h2">Price history</h2>
            <div className="panel">
              <PriceHistory tcg={windowPoints(series, historyThrough())} lows={freeLows(storeLowsOf(p), historyThrough())} recorded={recordedByMarket(storeLowsOf(p), historyThrough())} src={`/api/price-history/${p.slug}`} fx={m?.fx} through={historyThrough()} />
            </div>
          </section>
          <section id="prices" className="pp-o6 min-w-0 scroll-mt-28">
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4">
              <h2 className="sec-h2">{storesOpen > 0 ? `Where to buy it now: ${storesOpen} store${storesOpen === 1 ? "" : "s"} in stock` : storesPre > 0 ? `Pre-order at ${storesPre} store${storesPre === 1 ? "" : "s"} worldwide` : "Compare prices"}</h2>
              <CheckedAgo at={m?.updatedAt} />
            </div>
            <PriceTable ebayQuery={ebayQuery} tcgUrl={p.tcgUrl || undefined} {...shipped} fx={m?.fx ?? { USD: 1 }} productId={p.id} page="card" amazon={amazon} image={p.image ? imageAt(p.image, "200w") : null} product={`${name}${p.number ? ` ${p.number}` : ""}`} checked={checked} />
              {sameSetCase && sealedTier(p.sealedType ?? "") === 1 && (
                <CaseLine input={{ box: { priceCents: ref ?? null }, kase: { id: sameSetCase.id, name: sameSetCase.name, tcgUrl: sameSetCase.tcgUrl, priceCents: caseCents ?? null, boxes: caseBoxes } }} />
              )}
              {options.length > 0 && <SetOption options={options} />}
              {sameSetCase && (
                <Link href={`/card/${sameSetCase.slug}`} prefetch={false} data-case-link=""
                  className="mt-3 flex min-h-12 flex-wrap items-center justify-between gap-2 rounded-xl border border-line px-4 py-3 text-sm hover:border-brand">
                  <span className="min-w-0 flex-1 basis-48">
                    <span className="block text-xs text-muted">Buying several? Compare the sealed case</span>
                    <span className="font-semibold underline underline-offset-2">{shortName(sameSetCase.name)}</span>
                  </span>
                  <span className="tabular-nums">{caseCents ? <>{marketPrice(caseCents)} <span className="text-xs text-muted">TCGplayer market{caseBoxes ? ` · ${marketPrice(perBoxCents(caseCents, caseBoxes))} a box, ${caseBoxes} boxes` : ""}</span></> : "Compare prices"} →</span>
                </Link>
              )}
            {/* Fiverr usability review, 2026-11-25: "is this looking at all the pricing, or only the sites you get a commission from?" */}
            <p className="mt-2 text-xs text-muted">
              Every store we track is listed, whether it pays us or not, sorted by total with delivery. <Link className="link" href="/methodology">How we compare</Link>
            </p>
            <PremiumLine at="item" />
            {/* gp1 (lib/xp.ts): the price checker's entry line, held out for half the visitors until buy clicks are proven safe. */}
            {p.kind === "sealed" && (
              <>
                <XpSeen id="gp1" />
                <XpShow id="gp1" arm="on">
                  <p className="mt-2 text-sm">
                    <Link className="link" href={goodPricePath(p.slug)} data-place="gp1">Quoted a different price? Check if it’s a good deal</Link>
                  </p>
                </XpShow>
              </>
            )}
          </section>
          {/* The page's one ad block, right after the prices (2026-12-27: it sat at the very end, where few got to); never above them or beside a buy button. */}
          <InlineAds ads={cardAds({ setId: p.setId, kind: p.kind, exclude: p.id, fill: true, limit: 10 })} search={adSearch(set?.name, set)} page="card" about={set ? { id: set.id, name: set.name, skip: p.id } : null} className="pp-o7" />
          <AdSlot slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_CARD} className="pp-o8" />
          <section id="faq" className="prose-site pp-o8 max-w-none scroll-mt-28">
            <h2 className="sec-h2">Is {name} worth it?</h2>
            {/* Written from this product's own prices, stock and history (lib/buyer-read.ts, 2026-11-23 SEO quality pass). */}
            {read.map((t, k) => <p key={k}>{t}</p>)}
            {timing && (
              <>
                <h3>{timing.q}</h3>
                <p>{timing.a}</p>
                <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: [{ "@type": "Question", name: timing.q, acceptedAnswer: { "@type": "Answer", text: timing.a } }] }} />
              </>
            )}
            <p className="text-muted">Prices from {SITE.stores.length} stores and TCGplayer are checked twice a day.</p>
          </section>
        </div>
      </div>
      {/* The cards worth pulling (lib/chase-cards.ts, 2026-12-07): the set's most valuable singles, by TCGplayer group id. */}
      {p.kind === "sealed" && set && !isPreorder(set) && <ChaseCards groupId={set.id} setName={set.name} page="card" />}
      {related.length > 0 && (
        <section>
          <h2 className="shop-row-title mb-5">More from {set?.name}</h2>
          <TileGrid items={related} />
        </section>
      )}
    </article>
  );
}
