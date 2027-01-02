import { OpenPacks } from "@/components/OpenPacks";
import { hasVirtualPack } from "@/lib/virtual-pack";
import { RegionLine } from "@/components/RegionLine";
import { TitleAds } from "@/components/TitleAds";
import { setRead } from "@/lib/buyer-read";
import { historyThrough as _ht, priceOf as _po, refCents as _rc, releaseSetOf } from "@/lib/data";
import { money } from "@/lib/format";
import type { Metadata } from "next";
import Link from "@/components/Link";
import { notFound, permanentRedirect } from "next/navigation";
import { gameHubOfLine, gameHubOfSet } from "@/lib/data";
import { culledSetRedirect } from "@/lib/culled";
import { SITE } from "@/site.config";
import { shortDate } from "@/lib/format";
import { canon } from "@/lib/site";
import { setBySlug, setListing, summaryOf } from "@/lib/data";
import { byMarket, setAnswer } from "@/lib/answer-lines";
import { AnswerLine } from "@/components/AnswerLine";
import { robotsFor } from "@/lib/robots-meta";
import { preorderSetList, sealedInSet, setAnswerInput } from "@/lib/hubs";
import { isPreorder, preorderPath } from "@/lib/preorders";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { shortName } from "@/lib/names";
import { TileGrid } from "@/components/ProductTile";
import { ChaseCards } from "@/components/ChaseCards";
import { JsonLd } from "@/components/JsonLd";
import { abs } from "@/lib/site";
import { fitTitle } from "@/lib/seo-title";
import { headlineWord, seoSet, setPhrase, setTitleLadder } from "@/lib/game-seo";
import { productOffers } from "@/lib/product-page";
import { setFacts } from "@/lib/set-facts";
import { lineOfSet } from "@/lib/lines";
import { storeName } from "@/lib/share";
import { refCents } from "@/lib/data";
import { todayIso } from "@/lib/preorders";
import { postsAbout } from "@/lib/posts";
import { imageAt } from "@/lib/image";
import { casesFirst, ebayButton } from "@/lib/big-ticket-items";
import { SealedQuickBuy } from "@/components/SealedQuickBuy";
import { adSearch, pageAds } from "@/lib/card-ads";
import { sealedSets } from "@/lib/hubs";
import { Fold, Folds } from "@/components/Fold";
import { boxesInCase } from "@/lib/case-boxes";
import { packOfBox } from "@/lib/packs";
import { ShareButton } from "@/components/ShareButton";

export const dynamic = "force-dynamic"; // one CDN copy per URL (next.config.js CDN_PAGES), never ISR

// Sealed only (owner, 2026-11-06): a set page is the set's booster boxes, packs, tins and decks at every store. A set
// with no sealed product (promo and tournament card groups) has no page any more: it 301s to /sealed.

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const s = setBySlug(params.slug);
  if (!s) return {};
  const sealed = sealedInSet(s.id);
  const count = sealed.length;
  if (!count) return {};
  // In the game's own words (lib/game-seo.ts, DECISIONS.md 2026-11-18): "One Piece The Dominance of God (OP18) Booster
  // Box & Sealed Prices", never "TCG The Dominance of God".
  const types = sealed.map((p) => p.sealedType);
  const title = fitTitle(setTitleLadder(s, types));
  const word = headlineWord(types, lineOfSet(s)).toLowerCase().replace("etb", "ETB");
  return {
    title,
    description: isPreorder(s)
      ? `${setPhrase(s)} pre-order prices for ${count} sealed product${count === 1 ? "" : "s"}.${s.releasedOn && s.releasedOn > todayIso() ? ` Release date ${shortDate(s.releasedOn)}.` : ""} Compare stores by country and check TCGplayer market prices.`
      : `${setPhrase(s)} ${word}, pack and sealed prices. Compare ${count} sealed product${count === 1 ? "" : "s"} by store and country, with TCGplayer market prices and availability.`,
    ...canon(`/sets/${s.slug}`),
    // Only a set with an indexable product asks to be indexed (lib/data.ts setListing, DECISIONS.md 2026-11-30 and 2026-12-22).
    ...robotsFor(setListing(s.id)),
    openGraph: { ...canon(`/sets/${s.slug}`).openGraph, title: title.absolute },
  };
}

export default function SetPage({ params }: { params: { slug: string } }) {
  const s = setBySlug(params.slug);
  if (!s) {
    // A set whose last product lost its page is in no list any more (30 of them answered 404 on 2026-12-23).
    const to = culledSetRedirect(params.slug, gameHubOfLine);
    if (to) permanentRedirect(to);
    notFound();
  }
  const sealed = sealedInSet(s.id);
  if (!sealed.length) permanentRedirect(gameHubOfSet(s.slug));
  const line = lineOfSet(s);
  // Neighbours and "other sets" stay inside the set's own game (Cardmarket's game > set > product tree): a Pokémon
  // set page linked Magic and Digimon sets before (DECISIONS.md 2026-11-18).
  const listed = sealedSets().filter((x) => !line || x.line === s.line);
  const seo = seoSet(s);
  const facts = setFacts({
    phrase: setPhrase(s),
    releasedOn: s.releasedOn ?? null,
    upcoming: isPreorder(s),
    today: todayIso(),
    products: sealed.map((p) => { const sm = summaryOf(p.id); return { name: shortName(p.name), sealedType: p.sealedType, tcgCents: refCents(p.id), best: sm.best, inStockSources: sm.inStockSources }; }),
    storeName,
  });
  const heading = `${seo.game ? `${seo.game} ` : ""}${seo.name} sealed prices`;
  const answer = setAnswerInput(s, heading);
  const i = listed.findIndex((x) => x.id === s.id);
  const newer = i > 0 ? listed[i - 1] : null;
  const older = i >= 0 && i < listed.length - 1 ? listed[i + 1] : null;
  const others = listed.filter((x) => x.id !== s.id).slice(0, 12);
  const guides = postsAbout([s.name, s.code]).slice(0, 4);
  // "<set> prices at a glance", from the set's own products (lib/buyer-read.ts setRead, 2026-11-23 SEO quality pass):
  // stores only (never eBay, TCGplayer or Amazon), each market's cheapest in its own currency.
  const glance = setRead({
    name: s.name,
    releasedOn: s.releasedOn,
    upcoming: isPreorder(s),
    today: _ht(),
    money,
    marketName: (m) => String(m),
    products: sealed.map((p) => {
      const e = _po(p.id);
      const live = e.offers.filter((o) => o.inStock && !o.preorder && !["ebay", "tcgplayer", "amazon"].includes(o.source));
      const best = new Map<string, { market: string; currency: string; cents: number }>();
      for (const o of live) if (!best.has(o.market) || best.get(o.market)!.cents > o.cents) best.set(o.market, { market: o.market, currency: o.currency, cents: o.cents });
      return { name: shortName(p.name), sealedType: p.sealedType, refCents: _rc(p.id), change30d: e.change30d, best: [...best.values()], inStockStores: new Set(live.map((o) => o.source)).size };
    }),
  });
  return (
    <div className="flex flex-col gap-8 sm:gap-10">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: `${s.name} sealed products`,
          numberOfItems: sealed.length,
          itemListElement: sealed.slice(0, 30).map((p, i) => ({ "@type": "ListItem", position: i + 1, name: shortName(p.name), url: abs(`/card/${p.slug}`) })),
        }}
      />
      {/* The minimal look (2026-11-13): the headline, one line and the way to the set's pre-order page, then the products: the buy
          block first (the page's earner), the grid under it. The set's guides are folded under the grid. */}
      <div>
        <Breadcrumbs items={[line ? { name: line.short, href: `/games/${line.slug}` } : { name: "Sets", href: "/sets" }, { name: s.name }]} />
        <div className="list-head">
          <p className="eyebrow">{isPreorder(s) ? "Upcoming" : "Released"} {s.releasedOn ? shortDate(s.releasedOn) : ""}{seo.code ? ` · ${seo.code}` : ""}</p>
          <h1 className="page-h1 mt-2">{heading}</h1>
          <AnswerLine lines={byMarket((mk) => setAnswer(answer, mk))} tail={`${sealed.length} sealed product${sealed.length === 1 ? "" : "s"} compared.`} />
          <RegionLine />
          <TitleAds {...pageAds({ setId: s.id })} />
          <ShareButton path={`/sets/${s.slug}`} name={`${s.name} sealed prices`} medium="set" text={`${s.name}: every booster box and sealed price, compared on ${SITE.name}`} className="mt-3" />
          {preorderSetList().some((x) => x.id === s.id) && (
            <p className="mt-3 text-sm"><Link className="link font-semibold" href={preorderPath(s)}>{isPreorder(s) ? `${s.name} pre-order prices at every store →` : `${s.name} prices at every store →`}</Link></p>
          )}
        </div>
      </div>
      <SealedQuickBuy
        title={isPreorder(s) ? `Pre-order ${setPhrase(s)}` : `Buy ${s.name} booster boxes and sealed`}
        items={casesFirst(sealed).slice(0, 6).map((p) => {
          const pk = packOfBox(p, sealed);
          return { id: p.id, slug: p.slug, name: shortName(p.name), image: imageAt(p.image, "200w"), best: productOffers(summaryOf(p.id).best, isPreorder(releaseSetOf(p) ?? s)), stores: summaryOf(p.id).listedSources, boxes: boxesInCase(p, line), ebay: ebayButton(p), pack: pk ? { slug: pk.slug, best: productOffers(summaryOf(pk.id).best, isPreorder(s)) } : null };
        })}
      />
      {facts.length > 0 && (
        <section aria-label={`About ${s.name}`} className="max-w-3xl text-sm leading-relaxed text-muted">
          <p>{facts.join(" ")}</p>
          <p className="mt-2">Prices checked daily. <Link className="link" href="/how-we-pick-stores">How we pick and vet stores</Link> · <Link className="link" href="/methodology">How prices are compared</Link></p>
        </section>
      )}
      <section>
        <h2 className="sec-h2 mb-6">Every {s.name} sealed product</h2>
        <TileGrid items={sealed} />
      </section>
      {hasVirtualPack(s.id) && <OpenPacks setId={s.id} setName={s.name} pages={Object.fromEntries(sealed.map((p) => [p.id, `/card/${p.slug}`]))} />}
      {!isPreorder(s) && <ChaseCards groupId={s.id} setName={s.name} page="set" />}
      {glance.length > 0 && (
        <section className="prose-site max-w-none text-sm">
          <h2>{s.name} prices at a glance</h2>
          {glance.map((t, k) => <p key={k}>{t}</p>)}
        </section>
      )}
      {guides.length > 0 && (
        <Folds label={`More about ${s.name}`} className="">
          <Fold id="guides-h" title={`${s.name} guides`}>
            <ul className="list-disc pl-5 text-sm">{guides.map((g) => <li key={g.slug}><Link className="link" href={`/blog/${g.slug}`}>{g.title}</Link></li>)}</ul>
          </Fold>
        </Folds>
      )}
      <nav className="flex flex-wrap justify-between gap-3 text-sm" aria-label="Neighbouring sets">
        {older ? <Link className="link" href={`/sets/${older.slug}`}>← {older.name}</Link> : <span />}
        {newer && <Link className="link" href={`/sets/${newer.slug}`}>{newer.name} →</Link>}
      </nav>
      {others.length > 0 && (
        <section>
          <h2 className="mb-3 font-display text-lg font-bold tracking-tight">Other {line?.short ?? SITE.gameShort} sets</h2>
          <div className="flex flex-wrap gap-2">{others.map((x) => <Link key={x.id} href={`/sets/${x.slug}`} className="chip">{x.name}</Link>)}</div>
        </section>
      )}
    </div>
  );
}
