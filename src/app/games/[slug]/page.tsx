import { RegionLine } from "@/components/RegionLine";
import { TitleAds } from "@/components/TitleAds";
import { asiaAlternates } from "@/lib/asia/paths";
import { MoreRow } from "@/components/MoreRow";
import { HubOffer } from "@/components/HubOffer";
import type { Metadata } from "next";
import { SetWall } from "@/components/list/SetWall";
import { FoldFinder } from "@/components/FoldFinder";
import { packLine, packPhoto } from "@/lib/pack";
import { AdBanners } from "@/components/AdBanners";
import { adSearch, pageAds } from "@/lib/card-ads";
import Link from "@/components/Link";
import { notFound } from "next/navigation";
import { SITE } from "@/site.config";
import { canon, abs } from "@/lib/site";
import { robotsFor } from "@/lib/robots-meta";
import { fitTitle } from "@/lib/seo-title";
import { lineBySlug } from "@/lib/lines";
import { GAME_TYPE_MIN, gameListing, gameSealed, gameTypeHubs, gameView, hubItem } from "@/lib/game-hubs";
import { gameHubDescription, gameHubTitleLadder } from "@/lib/hub-snippet";
import { storeName } from "@/lib/share";
import { todayIso } from "@/lib/preorders";
import { meta, priceOf, productsInSet, refCents } from "@/lib/data";
import { byMarket, dayOf, gameAnswer } from "@/lib/answer-lines";
import { AnswerLine } from "@/components/AnswerLine";
import { gameAnswers } from "@/lib/game-answers";
import { money, shortDate } from "@/lib/format";
import { imageAt } from "@/lib/image";
import { TileGrid } from "@/components/ProductTile";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ebayButton } from "@/lib/big-ticket-items";
import { SealedQuickBuy, type QuickBuyItem } from "@/components/SealedQuickBuy";
import { boxesInCase } from "@/lib/case-boxes";
import { shortName } from "@/lib/names";
import { productOffers } from "@/lib/product-page";
import { isPreorder } from "@/lib/preorders";
import { releaseSetOf, summaryOf } from "@/lib/data";
import { JsonLd } from "@/components/JsonLd";

/** RiftCompare's giveaway closes 14 Dec 2026, 23:59 Sydney (its lib/giveaway.ts). */
const RB_GIVEAWAY_CLOSES = "2026-12-14T12:59:59Z";

export const dynamic = "force-dynamic"; // one CDN copy per URL (next.config.js CDN_PAGES), never ISR

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const line = lineBySlug(params.slug);
  if (!line) return {};
  const v = gameView(line);
  // Written from today's data (lib/hub-snippet.ts; page scorecard 2026-11-23): the kinds this game really has, then one real US
  // store price for its newest released booster box beside TCGplayer's market.
  const items = gameSealed(line).map(hubItem);
  const short = line.seo?.name ?? line.short;
  const title = fitTitle(gameHubTitleLadder(line.name, short, items.map((i) => i.sealedType)));
  return {
    title,
    description: gameHubDescription({ short, items, sets: v.sets.length, stores: SITE.stores.length, today: todayIso(), storeName }),
    ...canon(`/games/${line.slug}`),
    alternates: { canonical: `/games/${line.slug}`, ...asiaAlternates(`/games/${line.slug}`) },
    ...robotsFor(gameListing(line.id)),
    openGraph: { ...canon(`/games/${line.slug}`).openGraph, title: title.absolute },
  };
}

/** The set tiles shown before "Show all": two rows on a desktop. */
const FIRST_SETS = 12;
const CASES_SHOWN = 8;
/** A case of booster boxes, not of bundles, tins or decks. */
const BOX_CASE = /\bbooster (?:box|display) case\b/i;

export default function GamePage({ params }: { params: { slug: string } }) {
  const line = lineBySlug(params.slug);
  if (!line) notFound();
  const v = gameView(line);
  // A game with no product today has no page (it comes back with its first product).
  if (!v.sealed) notFound();
  const answers = hubAnswers(line, v);
  return (
    <div className="flex flex-col gap-10 sm:gap-14" style={{ ["--game" as string]: line.color }}>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "ItemList", name: `${line.name} sets`, numberOfItems: v.sets.length, itemListElement: v.sets.slice(0, 30).map((s, i) => ({ "@type": "ListItem", position: i + 1, name: s.name, url: abs(`/sets/${s.slug}`) })) }} />
      <div>
        <Breadcrumbs items={[{ name: "Games", href: "/games" }, { name: line.name }]} />
        <div className="list-head">
          {line.logo && (
            <span className="game-logo mb-3" aria-hidden="true" style={{ backgroundImage: `url(${line.logo})` }} />
          )}
          <h1 className="page-h1">{line.name} prices</h1>
          <AnswerLine lines={byMarket((mk) => gameAnswer({ short: line.seo?.name ?? line.short, items: gameSealed(line).map(hubItem), day: dayOf(meta()?.updatedAt), today: todayIso() }, mk))} className="mt-2 max-w-3xl" />
          <p className="mt-2 max-w-3xl text-sm text-muted">{line.blurb} {v.sets.length} sets · {v.sealed} sealed products, compared across TCGplayer, eBay, Amazon and {SITE.stores.length} stores.</p>
          {v.newest && <p className="mt-3"><Link className="btn-primary" href={`/sets/${v.newest.slug}`}>Newest set: {v.newest.name} →</Link></p>}
          <RegionLine />
          <TitleAds {...pageAds({ line: line.id })} />
          <HubOffer products={gameSealed(line)} game />
        </div>
      </div>

      {/* RiftCompare's Riftbound giveaway, on the Riftbound page only and only until it closes (owner, 2026-11-22: "we need
          more people to sign up to our giveaway"). One natural contextual link to the Riftbound sister, per the network rules. */}
      {line.id === "rb" && Date.now() < Date.parse(RB_GIVEAWAY_CLOSES) && (
        <p className="-mt-4 rounded-xl border border-line p-3 text-sm">
          <b>Free Riftbound giveaway:</b> win a Miss Fortune, Captain alt art (worldwide, closes 14 Dec).{" "}
          <a className="font-semibold text-brand underline-offset-2 hover:underline" href="https://riftcompare.com/giveaway?utm_source=tcgprices&utm_medium=referral&utm_campaign=giveaway" rel="nofollow">Enter free on RiftCompare →</a>
        </p>
      )}

      <nav aria-label={`${line.name} product types`} className="type-tabs">
        <MoreRow>
          <ul className="scroller type-row">
          {gameTypeHubs(line).filter((h) => h.items.length >= GAME_TYPE_MIN).map((h) => (
            <li key={h.slug}><Link href={`/games/${line.slug}/${h.slug}`} className="type-pill">{h.label} <span className="tabular text-xs text-faint">{h.items.length}</span></Link></li>
          ))}
          </ul>
        </MoreRow>
      </nav>

      {v.boxes.length > 0 && (
        <section>
          <h2 className="sec-h2 mb-3">{line.name} booster boxes</h2>
          <TileGrid items={v.boxes.slice(0, 6)} strip />
        </section>
      )}

      {/* Cases (2026-12-29): a game's dearest orders are whole cases, and they sat behind a set page. Newest set first, with the price a box. */}
      <SealedQuickBuy title={`${line.name} booster box cases`} from="game_cases" items={caseItems(line)} />

      {v.decks.length > 0 && (
        <section>
          <h2 className="sec-h2 mb-3">{line.name} starter decks</h2>
          <TileGrid items={v.decks.slice(0, 6)} strip />
        </section>
      )}


      <section>
        <h2 className="sec-h2 mb-3">Every {line.name} set, newest first</h2>
        {/* The newest as photo tiles, the rest as rows behind "Show all" (every link stays in the HTML), each with its booster box's
            market price: it was one bare table of up to 70 rows. */}
        <div data-ff-root>
          <noscript><style>{`.ff-x{display:flex!important}.ff-box,[data-ff-more]{display:none!important}`}</style></noscript>
          {v.sets.length > FIRST_SETS && <div className="mb-5 max-w-md"><FoldFinder placeholder={`Find a ${line.short} set`} noun="sets" /></div>}
          <div data-ff-group className="ff-group">
            <SetWall
              first={FIRST_SETS}
              sets={v.sets.map((s, i) => {
                const sealed = productsInSet(s.id).filter((p) => p.kind === "sealed" && p.sealedType !== "Insert");
                const box = sealed.find((p) => p.sealedType === "Booster Box");
                const value = box ? refCents(box.id) : null;
                const photo = i < FIRST_SETS ? imageAt((box?.image ? box : sealed.find((p) => p.image))?.image, "400w") : null;
                return packLine([s.slug, s.name, s.releasedOn ? shortDate(s.releasedOn) : "Date to be announced", value ? `Box ${money(value)} · ${sealed.length} sealed` : `${sealed.length} sealed`, s.upcoming ? "1" : "", photo ? packPhoto(photo) : ""]);
              })}
            />
            {v.sets.length > FIRST_SETS && <button type="button" data-ff-more className="btn-soft mt-5 min-h-11 px-5">Show all {v.sets.length} {line.short} sets</button>}
          </div>
        </div>
      </section>

      {answers.length > 0 && (
        <section aria-labelledby="quick-answers">
          <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: answers.map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })) }} />
          <h2 id="quick-answers" className="sec-h2 mb-3">{line.seo?.name ?? line.short} quick answers</h2>
          <dl className="flex max-w-3xl flex-col gap-4">
            {answers.map((x) => (
              <div key={x.q}>
                <dt className="font-semibold">{x.q}</dt>
                <dd className="mt-1 text-muted">{x.a}</dd>
              </div>
            ))}
          </dl>
          {/* One link to the cross-game guide (page two for "how much is a booster box", Search Console 28 Nov). */}
          <p className="mt-4 text-sm"><Link className="link" href="/blog/how-much-does-a-booster-box-cost">How booster box prices compare across every game →</Link></p>
        </section>
      )}

      {/* The ad banners sit below the page's own content, never under the hero (2026-11-19, core-update quality pass). */}
      <AdBanners {...adSearch(null, { line: line.id })} page="game" />
    </div>
  );
}

/** The booster box cases someone can order today, newest set first; with the price a box where the count is known (every game since 2026-12-31; it was Gundam alone). */
function caseItems(line: NonNullable<ReturnType<typeof lineBySlug>>): QuickBuyItem[] {
  return gameSealed(line)
    .map((p) => ({ p, set: releaseSetOf(p), boxes: boxesInCase(p, line) }))
    .filter((x) => x.set && (x.boxes || BOX_CASE.test(x.p.name)))
    .map(({ p, set, boxes }) => ({ id: p.id, slug: p.slug, name: shortName(p.name), image: imageAt(p.image, "200w"), best: productOffers(summaryOf(p.id).best, isPreorder(set!)), stores: summaryOf(p.id).listedSources, boxes, ebay: ebayButton(p), day: set!.releasedOn ?? "" }))
    .filter((x) => x.best.length > 0)
    .sort((a, b) => b.day.localeCompare(a.day))
    .slice(0, CASES_SHOWN)
    .map(({ day: _day, ...item }) => item);
}

// The quick answers' inputs from today's data (lib/game-answers.ts): every sealed product's offers, counted per store.
const NOT_A_STORE = new Set(["tcgplayer", "ebay", "amazon"]);
function hubAnswers(line: NonNullable<ReturnType<typeof lineBySlug>>, v: ReturnType<typeof gameView>) {
  const sealed = gameSealed(line);
  const anywhere = new Set<string>();
  const us = new Map<string, { name: string; n: number }>();
  for (const p of sealed) {
    const seen = new Set<string>();
    for (const o of priceOf(p.id).offers) {
      if (NOT_A_STORE.has(o.source)) continue;
      anywhere.add(o.source);
      if (o.market !== "US" || o.currency !== "USD" || !o.inStock || o.preorder || seen.has(o.source)) continue;
      seen.add(o.source);
      const hit = us.get(o.source) ?? { name: storeName(o), n: 0 };
      hit.n += 1;
      us.set(o.source, hit);
    }
  }
  return gameAnswers({
    short: line.seo?.name ?? line.short,
    items: sealed.map(hubItem),
    sets: v.sets.map((s) => ({ name: s.name, releasedOn: s.releasedOn ?? null, upcoming: !!s.upcoming })),
    stores: [...us.values()].sort((a, b) => b.n - a.n || a.name.localeCompare(b.name)),
    storesAnywhere: anywhere.size,
    today: todayIso(),
    storeName,
  });
}
