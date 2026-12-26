import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "@/components/Link";
import { SITE } from "@/site.config";
import { canon } from "@/lib/site";
import { deals, meta, setById, storeDealsIn, type Deal, type StoreDeal } from "@/lib/data";
import { BoxingDayDeals } from "@/components/BoxingDayDeals";
import { boxingPush } from "@/lib/boxing-push";
import { adSearch, cardAds } from "@/lib/card-ads";
import { money } from "@/lib/format";
import { splitDeals } from "@/lib/black-friday";
import { AnswerParts } from "@/components/AnswerLine";
import { SaleRows, type SaleRow } from "@/components/SaleRows";
import { YourCountryFirst } from "@/components/YourCountryFirst";
import { rankBy } from "@/lib/home-demand";
import { saleDeals, saleLine } from "@/lib/home-line";
import { isPreorder } from "@/lib/preorders";
import { FIRST_IN } from "@/lib/visitor-market";
import { listRegions, saleHeading, saleIntro, saleWhen, saleYear, SALE_SEASONS, type SaleSlug, saleIndexable } from "@/lib/sale-seasons";
import type { Market, Product } from "@/lib/site-types";

// The seasonal sale pages (DECISIONS.md, "Seasonal sale pages", 2026-11-02): /boxing-day,
// /january-sales and /lunar-new-year, one URL each kept every year, like /black-friday. Each lists
// today's real store deals in every market the site has stores in, in that market's own currency:
// US prices under TCGplayer's market price (the Black Friday page's deals()), and in every market the
// cheapest in-stock store at least 10% under the median of that market's stores. Never a "was" price,
// a countdown or an invented sale. The visitor's own country stands first (2026-12-23, YourCountryFirst), what people open most first in it.

const today = () => (meta()?.updatedAt ?? new Date().toISOString()).slice(0, 10);

/** Which markets lead on each page: where the day is a sale day first. */
const ORDER: Record<SaleSlug, Market[]> = {
  "boxing-day": ["AU", "UK", "CA", "US", "EU", "SG"],
  "january-sales": ["UK", "US", "AU", "CA", "EU", "SG"],
  "lunar-new-year": ["SG", "AU", "CA", "US", "UK", "EU"],
  "valentines-day": ["US", "UK", "CA", "AU", "EU", "SG"],
};
export const IN: Record<Market, string> = { US: "the US", UK: "the UK", CA: "Canada", AU: "Australia", EU: "Europe", SG: "Singapore" };
export const ADJ: Record<Market, string> = { US: "US", UK: "UK", CA: "Canadian", AU: "Australian", EU: "European", SG: "Singapore" };

function marketsFor(slug: SaleSlug): Market[] {
  const have = new Set(SITE.stores.map((s) => s.market));
  return ORDER[slug].filter((m) => have.has(m));
}

export function saleMetadata(slug: SaleSlug): Metadata {
  const year = saleYear(slug, today());
  const regions = listRegions(marketsFor(slug).map((m) => IN[m]));
  return {
    title: `${SITE.gameShort} ${saleHeading(slug, year)}: Store Prices Compared`,
    description: `${SALE_SEASONS[slug].name} ${year} ${SITE.game} deals: booster boxes, sealed product and cards that stores in ${regions} sell under the other stores or TCGplayer today, updated every day.`,
    ...canon(`/${slug}`),
    ...(saleIndexable(slug, new Date().toISOString().slice(0, 10)) ? {} : { robots: { index: false, follow: true } }),
  };
}

/** `lead` is a page's own opening with its own h1 (/boxing-day, components/boxing): it stands across the page in place of the plain header. */
export function SaleSeasonPage({ slug, lead }: { slug: SaleSlug; lead?: ReactNode }) {
  const year = saleYear(slug, today());
  const markets = marketsFor(slug);
  const regions = listRegions(markets.map((m) => IN[m]));
  const countries = markets.map((m) => ({ m, lists: listsOf(m) }));
  const open = countries.filter((c) => c.lists.length > 0);
  const quiet = countries.filter((c) => !c.lists.length);
  // Boxing Day and Boxing Week (owner, 2026-12-25): the bold band and its eBay and TCGplayer tiles lead this page too.
  const push = slug === "boxing-day" ? boxingPush() : null;
  const seen = new Set<number>();
  const usDeals = push ? rankBy(deals(Infinity).filter((d) => isOut(d) && !seen.has(d.p.id) && !!seen.add(d.p.id)), (d) => d.p) : [];
  const asOf = meta()?.updatedAt
    ? new Date(meta()!.updatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
    : null;

  return (
    <>
      {lead}
      <article className="flex max-w-4xl flex-col gap-8">
        {lead ? (
          <header className="mt-8 flex flex-col gap-3">
            <h2 className="font-display text-3xl font-black">More deals today</h2>
            <p className="flex flex-wrap gap-2 text-sm">
              {open.map(({ m }) => (
                <a key={m} className="chip" href={`#${m.toLowerCase()}`}>{IN[m].replace(/^the /, "")}</a>
              ))}
            </p>
          </header>
        ) : (
          <header className="flex flex-col gap-2">
            <h1 className="font-display text-3xl font-black">{SITE.gameShort} {saleHeading(slug, year)}</h1>
            {/* Today's best first; what the day is stands at the end of the page (2026-12-22, lib/home-line.ts saleLine). */}
            <p className="max-w-3xl text-muted" data-answer="">
              <AnswerParts parts={saleLine(saleDeals(markets))} /> {saleWhen(slug, year)} Updated every day through the sales.
            </p>
            {open.length > 1 && (
              <p className="flex flex-wrap gap-2 text-sm">
                {open.map(({ m }) => (
                  <a key={m} className="chip" href={`#${m.toLowerCase()}`}>{IN[m].replace(/^the /, "")}</a>
                ))}
              </p>
            )}
          </header>
        )}

        {push && <BoxingDayDeals push={push} market="all" deals={usDeals} total={usDeals.length} ads={cardAds({ limit: 10 })} search={adSearch()} grid={false} />}

        <YourCountryFirst className="gap-8">
          {open.map((c) => (
            <MarketSection key={c.m} {...c} />
          ))}
          {quiet.length > 0 && (
            <p className="text-sm text-muted">Nothing in stock is 10% under the other stores in {listRegions(quiet.map((c) => IN[c.m]))} today. This fills in as stores cut prices.</p>
          )}
        </YourCountryFirst>

        <section className="card-surface flex flex-col gap-2 p-4 text-sm">
          <h2 className="text-lg font-bold">How to read this</h2>
          <p>
            {saleIntro(slug, year, regions)} Rebuilt from each day&apos;s store prices{asOf ? ` (last updated ${asOf})` : ""}, so bookmark it: the same page updates every day through the sales.
          </p>
          <p>
            Every price is a store&apos;s in-stock item price before shipping, in that country&apos;s own currency, never converted. In each country we list
            products whose cheapest store is at least 10% (and at most 45%: past that a listing is more likely the wrong product than a sale) under the middle price of three or more stores there. US prices are also compared with
            TCGplayer&apos;s market price (8% to 60% under it). A US price that TCGplayer&apos;s own listing beats by more than 5% is left out. Stores only: eBay and Amazon are never counted as a store or a deal.
          </p>
          <p>
            The products people open most come first, and nothing that is not out yet is listed. We only see what a store asks when we read its prices, so a sale can start or end between updates.
            There are no &ldquo;was&rdquo; prices here: always check the price on the store&apos;s page before you buy.
          </p>
          <p>
            {slug === "boxing-day" && <><Link className="link" href="/blog/boxing-day-tcg-deals-2026">Is it cheaper than Black Friday? →</Link> · </>}
            <Link className="link" href="/black-friday">Black Friday deals →</Link> · <Link className="link" href="/tools/deal-finder">Deal Finder →</Link> ·{" "}
            <Link className="link" href="/sealed">Every sealed product →</Link> · <Link className="link" href="/price-report">Monthly price report →</Link>
          </p>
        </section>
      </article>
    </>
  );
}

/** The products people open most, first: the widest gaps are dear cases nobody asks for. */
const PER_LIST = 24;

/** One list of a country: `heading` where it is not the country's first, `what` in one line, then its rows. */
interface SaleList {
  heading?: string;
  what: string;
  rows: SaleRow[];
}

/** A pre-order is no sale: nobody can have it this month, and TCGplayer's price of it has not settled. */
const isOut = (d: { p: Product }) => !isPreorder(setById(d.p.setId) ?? { upcoming: false, releasedOn: null });

/** What a deal's price is measured against: the middle of the stores that have it there, or TCGplayer's market price. */
export const underMiddle = (d: StoreDeal): SaleRow => ({ p: d.p, offer: d.offer, saving: d.saving, against: `middle of ${d.stores} stores: ${money(d.median, d.offer.currency)}` });
export const underMarket = (d: Deal): SaleRow => ({ p: d.p, offer: d.offer, saving: d.saving, against: `TCGplayer market price: ${money(d.market)}` });

/** Sealed product under the other stores of a country (and cards, on a site that has them); in the US then what is under TCGplayer. */
function listsOf(m: Market): SaleList[] {
  const underStores = (kind: "sealed" | "card") => rankBy(storeDealsIn(m, 400, kind).filter(isOut), (d) => d.p).slice(0, PER_LIST);
  const sealed = underStores("sealed");
  const cards = SITE.sealedOnly ? [] : underStores("card");
  const rule = `10% or more under the middle ${ADJ[m]} store, before shipping.`;
  const lists: SaleList[] = [
    { what: `Sealed product ${rule}`, rows: sealed.map(underMiddle) },
    { heading: `Cards in ${ADJ[m]} stores`, what: `Cards ${rule}`, rows: cards.map(underMiddle) },
  ];
  if (m === "US") {
    const shown = new Set([...sealed, ...cards].map((d) => d.p.id));
    const tcg = splitDeals(deals(400).filter((d) => d.offer.source !== "ebay" && d.offer.source !== "amazon" && !shown.has(d.p.id) && isOut(d)), Infinity);
    const under = (list: Deal[]) => rankBy(list, (d) => d.p).slice(0, PER_LIST).map(underMarket);
    lists.push({ heading: "Under TCGplayer's market price", what: "More sealed product at US stores, 8% or more under what it sells for on TCGplayer, before shipping.", rows: under(tcg.sealed) });
    if (!SITE.sealedOnly) lists.push({ heading: "Cards under TCGplayer's market price", what: "Cards at US stores, 8% or more under what they sell for on TCGplayer, before shipping.", rows: under(tcg.cards) });
  }
  return lists.filter((l) => l.rows.length > 0);
}

function MarketSection({ m, lists }: { m: Market; lists: SaleList[] }) {
  return (
    <section id={m.toLowerCase()} className={`flex scroll-mt-20 flex-col gap-6 ${FIRST_IN[m]}`}>
      {lists.map((l, i) => (
        <div key={l.what} className="flex flex-col gap-2">
          {i === 0 && <h2 className="text-2xl font-bold">Deals in {ADJ[m]} stores</h2>}
          {l.heading && <h3 className="text-lg font-bold">{l.heading}</h3>}
          <p className="text-sm text-muted">{l.what}</p>
          <SaleRows rows={l.rows} />
        </div>
      ))}
    </section>
  );
}
