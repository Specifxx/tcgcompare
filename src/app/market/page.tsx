import type { Metadata } from "next";
import Link from "@/components/Link";
import { AnswerLine } from "@/components/AnswerLine";
import { JsonLd } from "@/components/JsonLd";
import { RegionLine } from "@/components/RegionLine";
import { TitleAds } from "@/components/TitleAds";
import { MarketTiles, SetBoard, WeekLists } from "@/components/market/MarketBoards";
import { byMarket, marketAnswer } from "@/lib/answer-lines";
import { dayRead, marketBoard, releases } from "@/lib/market-data";
import { BOARD_DAYS, TALLY_STORES } from "@/lib/market-board";
import { longDate } from "@/lib/preorders";
import { inOrder } from "@/lib/release-timeline";
import { fitTitle } from "@/lib/seo-title";
import { abs, canon } from "@/lib/site";
import { SITE } from "@/site.config";

// /market (owner, 2027-01-02, after CardWatch's market page): the week at the shops in one page. The tally and the boards read the shops'
// own prices only, never TCGplayer, eBay or Amazon, and never further back than the free week (lib/market-board.ts).
export const revalidate = 86400;
export const metadata: Metadata = {
  title: fitTitle([`${SITE.gameShort} Sealed Market This Week: Prices & Stock`, `${SITE.gameShort} Sealed Market This Week`, `${SITE.gameShort} Market This Week`]),
  description: `How sealed ${SITE.gameShort} prices moved at the shops this week: what got cheaper, what got dearer, what is back in stock and each set's box price.`,
  ...canon("/market"),
};
const H2 = "sec-h2 mb-3";

export default function MarketPage() {
  const { types, sets, by } = marketBoard();
  const next = inOrder(releases().coming)[0];
  const day = dayRead();
  return (
    <div className="flex flex-col gap-10">
      <JsonLd data={{ "@context": "https://schema.org", "@type": "ItemList", name: `${SITE.gameShort} sets on the market this week`, numberOfItems: sets.length, itemListElement: sets.map((s, i) => ({ "@type": "ListItem", position: i + 1, name: s.name, url: abs(`/sets/${s.slug}`) })) }} />
      <div>
        <p className="text-xs uppercase tracking-wide text-brand-400">Market · updated daily</p>
        <h1 className="page-h1">{SITE.gameShort} sealed market this week</h1>
        <AnswerLine lines={byMarket((m) => marketAnswer(by[m], m, day))} />
        <RegionLine />
        <TitleAds />
      </div>
      <MarketTiles by={by} next={next ? { date: longDate(next.date).replace(/ \d{4}$/, ""), name: next.name } : null} />
      <section>
        <h2 className={H2}>Set by set</h2>
        <p className="-mt-2 mb-3 text-sm text-muted">The lowest shop price and its change in {BOARD_DAYS} days.</p>
        <SetBoard types={types} sets={sets} by={by} />
      </section>
      <WeekLists by={by} h2={H2} />
      <nav aria-label="More on the market" className="flex flex-wrap gap-2 text-sm">
        {[["/releases", "Release calendar"], ["/movers", "TCGplayer price movers"], ["/tools/deal-finder", "Today's deals"], ["/preorders", "Pre-orders"], ["/sets", "Every set in order"]].map(([href, label]) => <Link key={href} href={href} className="chip min-h-11">{label}</Link>)}
      </nav>
      <p className="max-w-3xl text-sm text-muted">
        These are the shops&apos; own in-stock prices before shipping, each in its own currency. A product counts in the tally when {TALLY_STORES} or more shops have it today and a shop had it {BOARD_DAYS} days ago. The page says what the shelves did, not where prices go next.{" "}
        <Link className="link" href="/methodology">How we check prices</Link>
      </p>
    </div>
  );
}
