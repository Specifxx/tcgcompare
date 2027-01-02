import type { Metadata } from "next";
import { amazonSearchUrls } from "@/lib/affiliate";
import { windowPoints } from "@/lib/history-access";
import { freeLows, recordedByMarket } from "@/lib/history-chart";
import { meta } from "@/lib/data";
import { notFound, permanentRedirect } from "next/navigation";
import Link from "@/components/Link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { QuickEbayAds, QuickTcgAds } from "@/components/CardAds";
import { PageRailAds } from "@/components/PhoneTcgAds";
import { pageAds } from "@/lib/card-ads";
import { lineByCategory } from "@/lib/lines";
import { singleQuick } from "@/lib/singles/quick";
import { PriceTable } from "@/components/PriceTable";
import { PriceHistory } from "@/components/PriceHistory";
import { ShareButton } from "@/components/ShareButton";
import { CheckedAgo } from "@/components/CardBuy";
import { SingleGrid } from "@/components/singles/SingleTile";
import { cardLinkRel, cardStats, cardTitle, cardValue, dayIndex, dayOfIndex, reprintsOf, setRank, type CardRow, type CardSet } from "@/lib/singles/cards";
import { cardInsights } from "@/lib/singles/insights";
import { readDetails, readHistory, readSearch, readSet, readSets, readStoreHistory, setBySlug, shownGame, singleListing } from "@/lib/singles/store";
import { robotsFor } from "@/lib/robots-meta";
import { cardEbayQuery, cardOffers, EPOCH_OFFSET, printingsOf, tileOf, toSeries } from "@/lib/singles/model";
import { cardImage, cardPath, gamePath, setPath, shortDate, usd } from "@/lib/singles/format";
import type { Game } from "@/lib/singles/games";
import { money, pct } from "@/lib/format";
import { canon } from "@/lib/site";
import { SealedQuickBuy } from "@/components/SealedQuickBuy";
import { sealedInSet } from "@/lib/hubs";
import { summaryOf } from "@/lib/data";
import { shortName } from "@/lib/names";
import { imageAt } from "@/lib/image";
import { setSealedPicks } from "@/lib/singles/set-sealed";
import { dayOf, singleStoreAnswer } from "@/lib/answer-lines";
import { AnswerLine } from "@/components/AnswerLine";

// One card's price page in TCG Prices' own design (owner, 2026-12-07): the same price table as a sealed product (eBay and
// TCGplayer pinned, then every US store that lists it Near Mint), the same price history chart (TCGplayer's market price against
// the cheapest store), then the card's facts. The price is TCGplayer's market price only (recent sales, US$), never a seller's
// ask. Google may list it once the singles import has released the card AND a store has it in stock (2026-12-14); every other engine
// may list any released card (2026-12-22, store.ts singleListing). The rest are live and noindex. A card that
// left TCGplayer's list redirects to its set. URLs are frozen (/singles/<game>/<set>/<card>).
export const dynamic = "force-dynamic";

type Loaded = { g: Game; set: CardSet; c: CardRow; cards: CardRow[] };
function load(params: { game: string; set: string; card: string }): Loaded | "set" | null {
  const g = shownGame(params.game);
  const set = g && setBySlug(g.slug, params.set);
  if (!g || !set) return null;
  const cards = readSet(g.slug, set.slug);
  const c = cards.find((x) => x.s === params.card);
  return c ? { g, set, c, cards } : "set";
}

function describe(g: Game, set: CardSet, c: CardRow): string {
  const parts = printingsOf(c).slice(0, 3).map(([k, v]) => `${usd(v)} ${k.toLowerCase()}`);
  const where = `${g.name} ${set.name}${c.no ? ` #${c.no}` : ""}`;
  const d = parts.length ? `${c.n} (${where}) price: ${parts.join(", ")} at TCGplayer's market price, updated daily, with price history.` : `${c.n} (${where}): no recent TCGplayer sales. Check eBay and TCGplayer listings for this card.`;
  return d.length <= 160 ? d : d.slice(0, 157).replace(/\s+\S*$/, "") + "…";
}

export function generateMetadata({ params }: { params: { game: string; set: string; card: string } }): Metadata {
  const x = load(params);
  if (!x || x === "set") return {};
  const { g, set, c } = x;
  const title = cardTitle(c, set, "TCG Prices").replace(/ \| TCG Prices$/, "");
  return {
    title,
    description: describe(g, set, c),
    ...canon(cardPath(g.slug, set.slug, c.s), { url: cardImage(c.id, 1000), alt: c.n }),
    ...robotsFor(singleListing(g, set.slug, c)),
  };
}

export default async function SinglesCard({ params }: { params: { game: string; set: string; card: string } }) {
  const x = load(params);
  if (x === "set") permanentRedirect(setPath(params.game, params.set));
  if (!x) notFound();
  const { g, set, c, cards } = x;
  const { generatedAt } = readSets(g.slug);
  const day = generatedAt.slice(0, 10);
  const priceDay = dayOf(generatedAt);
  const value = cardValue(c.p);
  const rows = printingsOf(c);
  const [pts, lows, details] = await Promise.all([readHistory(g.slug, set.slug, c.id), readStoreHistory(g.slug, set.slug, c.id), readDetails(g.slug, set.slug, c.id)]);
  const through = day ? dayIndex(day) : 0;
  const offers = cardOffers(g, set, c);
  // "Chasing this card? Open the set" (owner, 2026-12-17: TCGplayer earnings): the card's set's booster box, then its ETB or bundle,
  // in stock, the same picks and buy buttons as the singles set page (lib/singles/set-sealed.ts), by the set's TCGplayer group id.
  // A sealed order earned about twice a singles order in the 30 days to 17 Dec. Click tag singles_card_sealed.
  const openSet = setSealedPicks(sealedInSet(set.groupId), (id) => ({ best: summaryOf(id).best, sellers: summaryOf(id).inStockSources })).slice(0, 2);
  // TCGplayer's listings under the photo: the quick view's own answer for this card.
  const quick = await singleQuick(`s~${g.slug}~${set.slug}~${c.s}`);
  const adProduct = { id: c.id, name: `${c.n}${c.no ? ` ${c.no}` : ""}`, img: cardImage(c.id, 400), offers: offers.filter((o) => o.source === "ebay" || o.source === "tcgplayer") };
  const storeRows = offers.filter((o) => o.source !== "tcgplayer");
  const stats = cardStats(pts, value, through);
  const rank = setRank(cards, c.id);
  const setNames = new Map(readSets(g.slug).sets.map((s) => [s.slug, s.name]));
  const reprints = reprintsOf(readSearch(g.slug), c.n, c.id).filter((r) => r[0] !== set.slug || r[3] !== c.no);
  const rpv = reprints.map((r) => r[4]).filter((v) => v > 0);
  const insights = cardInsights({
    name: c.n,
    setName: set.name,
    value,
    printings: rows,
    stats,
    rank,
    reprints: { count: reprints.length, cheapest: rpv.length ? Math.min(...rpv) : null, dearest: rpv.length ? Math.max(...rpv) : null },
    storeLow: storeRows.length ? Math.min(...storeRows.filter((o) => o.inStock).map((o) => o.cents)) : null,
    buyTop: null,
  });
  const name = `${c.n}${c.no ? ` ${c.no}` : ""}`;
  const path = cardPath(g.slug, set.slug, c.s);
  const others = cards
    .filter((o) => o.id !== c.id && (cardValue(o.p) ?? 0) > 0)
    .sort((a, b) => (cardValue(b.p) ?? 0) - (cardValue(a.p) ?? 0) || a.id - b.id)
    .slice(0, 10);
  const i = cards.indexOf(c);
  const prev = i > 0 ? cards[i - 1] : null;
  const next = i < cards.length - 1 ? cards[i + 1] : null;
  const detailRows: [string, string][] = [
    ["Game", g.name],
    ["Set", `${set.name}${set.abbr ? ` (${set.abbr})` : ""}`],
    ...(c.no ? [["Number", c.no] as [string, string]] : []),
    ...(c.r ? [["Rarity", c.r] as [string, string]] : []),
    ...(set.released ? [["Set released", shortDate(set.released)] as [string, string]] : []),
    ...(rows.length ? [["Printings", rows.map(([k]) => k).join(", ")] as [string, string]] : []),
    ["TCGplayer ID", String(c.id)],
    ...details,
  ];
  const facts: [string, string, string?][] = [
    ...(stats.high && stats.low && stats.high.v !== stats.low.v ? [["Tracked high", usd(stats.high.v), shortDate(dayOfIndex(stats.high.d))] as [string, string, string], ["Tracked low", usd(stats.low.v), shortDate(dayOfIndex(stats.low.d))] as [string, string, string]] : []),
    ...(rank ? [["Rank in set", `#${rank.rank}`, `of ${rank.of} priced`] as [string, string, string], ["Share of set value", `${rank.share}%`, `set total ${usd(rank.total)}`] as [string, string, string]] : []),
  ];
  return (
    <article className="flex flex-col gap-8">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: `${c.n}${c.no ? ` #${c.no}` : ""} (${g.name}, ${set.name})`,
          image: cardImage(c.id, 1000),
          url: `https://tcgprices.app${path}`,
          category: `${g.name} trading card`,
          sku: String(c.id),
          additionalProperty: [
            ...rows.map(([k, v]) => ({ "@type": "PropertyValue", name: `TCGplayer market price (${k})`, value: (v / 100).toFixed(2), unitCode: "USD", ...(day ? { dateModified: day } : {}) })),
            ...(c.r ? [{ "@type": "PropertyValue", name: "Rarity", value: c.r }] : []),
            ...(c.no ? [{ "@type": "PropertyValue", name: "Collector number", value: c.no }] : []),
          ],
        }}
      />
      <Breadcrumbs items={[{ name: "Singles", href: "/singles" }, { name: g.name, href: gamePath(g.slug) }, { name: set.name, href: setPath(g.slug, set.slug) }, { name: c.n }]} />
      {/* The quick view's order (owner, 2026-12-30), in the product page's own frame (styles/shop.css `.pp`). */}
      <div className="pp" data-item-page="">
        <div className="pp-side">
          <div className="pp-o1 pp-head" data-item="head">
            <img src={cardImage(c.id, 400)} alt={`${c.n}, ${set.name}${c.no ? ` #${c.no}` : ""}`} className="pp-card" width={400} height={558} fetchPriority="high" />
            <div className="min-w-0">
              <h1 className="pp-title">
                {c.n} {c.no && <span className="text-muted">{c.no}</span>} price
              </h1>
            <p className="mt-1 text-sm text-muted">
              {g.name} · {set.name}
              {c.r ? ` · ${c.r}` : ""}
            </p>
            <AnswerLine lines={{ US: singleStoreAnswer({ name: c.n, offers, day: priceDay }) }} className="mt-2 text-sm" />
              <a href="#prices" className="link mt-2 inline-flex min-h-8 items-center text-sm font-semibold">See every store&rsquo;s price&nbsp;<span aria-hidden="true">↓</span></a>
            </div>
          </div>
          <div className="pp-o2" data-item="tcg">{quick && <QuickTcgAds page product={adProduct} ads={quick.ads} search={quick.adSearch.tcgplayerUrl} marketPrice />}</div>
          <div className="pp-o5 min-w-0" data-item="actions">
            <div className="mt-3 flex flex-wrap items-baseline gap-x-6 gap-y-2">
              <p>
                <span className="tabular font-display text-3xl font-bold text-ink">{value != null ? money(value) : "No sales"}</span> <span className="text-sm text-muted">TCGplayer market{rows.length > 1 ? ` (${rows[0][0].toLowerCase()})` : ""}{priceDay ? <span className="hidden sm:inline"> on {priceDay}</span> : null}</span>
              </p>
              {(stats.ch7 != null || stats.ch30 != null) && (
                <p className="text-sm">
                  7d <span className={(stats.ch7 ?? 0) >= 0 ? "text-up" : "text-down"}>{pct(stats.ch7)}</span> · 30d <span className={(stats.ch30 ?? 0) >= 0 ? "text-up" : "text-down"}>{pct(stats.ch30)}</span>
                </p>
              )}
            </div>
            {rows.length > 1 && (
              <p className="mt-2 flex flex-wrap gap-2 text-xs">
                {rows.map(([k, v]) => (
                  <span key={k} className="chip">
                    {k} <b className="tabular">{money(v)}</b>
                  </span>
                ))}
              </p>
            )}
            <ShareButton path={path} name={name} medium="card" offers={offers} image={cardImage(c.id, 400)} refUsd={value} compact className="mt-3" />
          </div>
          <dl className="card-surface pp-o8 grid grid-cols-2 gap-x-3 gap-y-1.5 p-4 text-sm">
            {detailRows.map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-muted">{k}</dt>
                <dd className="min-w-0 break-words">{k === "Set" ? <Link className="link" href={setPath(g.slug, set.slug)}>{v}</Link> : v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="pp-main">
          <div className="pp-o3" data-item="ebay"><QuickEbayAds page product={adProduct} ads={quick?.ads} query={cardEbayQuery(g, set, c)} /></div>
          {pts.length > 1 && (
            <section id="history" className="card-surface pp-o4 scroll-mt-28 p-4">
              <h2 className="mb-2 text-lg font-bold">Price history</h2>
              <PriceHistory
                tcg={windowPoints(toSeries(pts), through + EPOCH_OFFSET)}
                lows={freeLows(lows.length ? { US: toSeries(lows) } : {}, through + EPOCH_OFFSET)}
                recorded={recordedByMarket(lows.length ? { US: toSeries(lows) } : {}, through + EPOCH_OFFSET)}
                src={`/api/price-history/s~${g.slug}~${set.slug}~${c.s}`}
                through={through + EPOCH_OFFSET}
              />
              {stats.since != null && <p className="mt-2 text-xs text-muted">TCGplayer&apos;s market price as we have read it each day since {shortDate(dayOfIndex(stats.since))}; we do not backfill older prices.</p>}
            </section>
          )}
          <section id="prices" className="pp-o6 min-w-0 scroll-mt-28">
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4">
              <h2 className="text-lg font-bold">{storeRows.length ? `Where to buy it now: ${storeRows.length} store${storeRows.length === 1 ? "" : "s"}` : "Where to buy it"}</h2>
              <CheckedAgo at={generatedAt || undefined} />
            </div>
            <PriceTable ebayQuery={cardEbayQuery(g, set, c)} tcgUrl={`https://www.tcgplayer.com/product/${c.id}`} offers={offers} fx={meta()?.fx ?? { USD: 1 }} productId={c.id} page="single" amazon={amazonSearchUrls(cardEbayQuery(g, set, c))} image={cardImage(c.id, 200)} product={name} />
            <p className="mt-2 text-xs text-muted">Store prices are each store&apos;s own Near Mint price in US$, as last read; check the store for the current price and shipping. Every store we read is listed, whether it pays us or not.</p>
          </section>
          {openSet.length > 0 && (
            <div className="pp-o7 min-w-0" data-open-set>
              <SealedQuickBuy
                title={`Chasing this card? Open ${set.name}`}
                from="singles_card_sealed"
                paidFirst
                items={openSet.map((p) => ({ id: p.id, slug: p.slug, name: shortName(p.name), image: imageAt(p.image, "200w"), best: summaryOf(p.id).best, stores: summaryOf(p.id).listedSources }))}
              />
            </div>
          )}
          {(insights.length > 0 || facts.length > 0) && (
            <section id="facts" className="pp-o7 scroll-mt-28">
              <h2 className="mb-2 text-lg font-bold">{c.n} at a glance</h2>
              {facts.length > 0 && (
                <dl className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {facts.map(([k, v, sub]) => (
                    <div key={k} className="card-surface p-3">
                      <dt className="text-xs text-muted">{k}</dt>
                      <dd className="tabular text-lg font-bold text-ink">{v}</dd>
                      {sub && <dd className="text-xs text-muted">{sub}</dd>}
                    </div>
                  ))}
                </dl>
              )}
              {insights.length > 0 && (
                <ul className="list-disc space-y-1 pl-5 text-sm">
                  {insights.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              )}
            </section>
          )}
          {reprints.length > 0 && (
            <section className="pp-o9">
              <h2 className="mb-2 text-lg font-bold">Other printings of {c.n}</h2>
              <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line text-sm">
                {reprints.map((r) => (
                  <li key={r[6]} className="flex items-baseline justify-between gap-3 px-4 py-2.5">
                    <span className="min-w-0">
                      <Link className="link" href={cardPath(g.slug, r[0], r[1])} rel={r[5] ? undefined : "nofollow"}>
                        {setNames.get(r[0]) ?? r[0]}
                      </Link>
                      {r[3] ? <span className="text-muted"> #{r[3]}</span> : null}
                    </span>
                    <span className="tabular shrink-0 font-semibold">{r[4] > 0 ? money(r[4]) : <span className="text-muted">no recent sales</span>}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {(prev || next) && (
            <nav aria-label="Next and previous card" className="pp-o10 flex flex-wrap justify-between gap-3 text-sm">
              {prev ? (
                <Link className="link" href={cardPath(g.slug, set.slug, prev.s)} rel={cardLinkRel(prev)}>
                  ← {prev.no ? `#${prev.no} ` : ""}
                  {prev.n}
                </Link>
              ) : (
                <span />
              )}
              {next && (
                <Link className="link" href={cardPath(g.slug, set.slug, next.s)} rel={cardLinkRel(next)}>
                  {next.no ? `#${next.no} ` : ""}
                  {next.n} →
                </Link>
              )}
            </nav>
          )}
        </div>
      </div>
      {others.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-bold">
            More <Link className="link" href={setPath(g.slug, set.slug)}>{set.name}</Link> card prices
          </h2>
          <SingleGrid items={others.map((o) => tileOf(g.slug, set.slug, set.name, o, cardLinkRel(o)))} />
        </section>
      )}
      <p className="text-xs text-muted">
        {c.n} is {c.no ? `card #${c.no} in ` : "a card from "}the {g.name} set {set.name}
        {c.r ? `, rarity ${c.r}` : ""}. {value != null ? `Its TCGplayer market price is ${usd(value)}${day ? ` as of ${shortDate(day)}` : ""}: what copies have recently sold for on TCGplayer, in US dollars.` : "It has no recent sales on TCGplayer."} We may earn a commission when you buy through eBay or TCGplayer; it never changes a price shown here.
      </p>
      <PageRailAds {...pageAds({ line: lineByCategory(g.category)?.id, setId: set.groupId })} />
    </article>
  );
}
