import { TitleAds } from "@/components/TitleAds";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "@/components/Link";
import { JsonLd } from "@/components/JsonLd";
import { SITE } from "@/site.config";
import { canon, SITE_URL } from "@/lib/site";
import { meta } from "@/lib/data";
import { money, pct } from "@/lib/format";
import { shortName } from "@/lib/names";
import { dayOf } from "@/lib/answer-lines";
import { reportMonth } from "@/lib/market-report";
import { OPEN_LICENCE, OPEN_LICENCE_URL } from "@/lib/open-data";
import { fitTitle } from "@/lib/seo-title";
import { BACK_DAYS, inBlackFridayWeek, MIN_COMPARED, MIN_DAYS, MIN_STORES_NAMED, priceReport, REPORT_CSV, REPORT_PATH, reportLead, WINDOW_DAYS, type BoxFigure } from "@/lib/price-report";

// The price report (lib/price-report.ts says how each figure is made): one dated page anybody can quote, redone with every import. One URL
// for good, so a link to it never goes stale. Shown to Google since 2026-12-29: every figure on it is ours, for every game, and no
// other page of the site has them (DECISIONS.md).
export const revalidate = 86400;

const usd = (c: number) => `US${money(c)}`;

export function generateMetadata(): Metadata {
  const r = priceReport();
  if (!r) return {};
  const month = reportMonth(meta()?.updatedAt);
  const title = fitTitle([`Booster Box Prices, ${month}: What Rose and Fell`, `Booster Box Prices, ${month}`]);
  return {
    title,
    description: `What a booster box costs in ${r.games.length} card games at US stores, against ${BACK_DAYS} days before: ${r.up} boxes rose, ${r.down} fell. Read daily from store prices. Free to quote, with a CSV.`,
    ...canon(REPORT_PATH),
    openGraph: { ...canon(REPORT_PATH).openGraph, title: title.absolute },
  };
}

const tone = (v: number) => (v >= 0.05 ? "text-up" : v <= -0.05 ? "text-down" : "text-muted");
const none = <span className="text-muted">no figure</span>;

function Movers({ title, rows }: { title: string; rows: BoxFigure[] }) {
  return (
    <div className="min-w-0">
      <h2 className="sec-h2 mb-3">{title}</h2>
      {!rows.length && <p className="text-sm text-muted">No box moved by 1% or more.</p>}
      <ol>
        {rows.map((b) => (
          <li key={b.p.id} className="flex items-center justify-between gap-3 border-t border-line py-2.5 text-sm">
            <span className="min-w-0 flex-1">
              <Link className="font-semibold hover:underline" href={`/card/${b.p.slug}`}>{shortName(b.p.name)}</Link>
              <span className="block text-xs text-muted">{b.game} · {b.stores} US stores have it</span>
            </span>
            <span className="text-right tabular-nums">
              <b>{money(b.now)}</b>
              <span className="block text-xs text-muted">was {money(b.was)}</span>
            </span>
            <span className={`w-16 text-right font-semibold tabular-nums ${tone(b.pct!)}`}>{pct(b.pct)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function PriceReportPage() {
  const r = priceReport();
  if (!r) notFound();
  const month = reportMonth(meta()?.updatedAt);
  const day = dayOf(r.through) ?? r.through;
  const before = dayOf(r.before) ?? r.before;
  const citation = `${SITE.name} price report, ${day}, ${SITE_URL}${REPORT_PATH}`;
  const dataset = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: `Booster box prices by trading card game, ${month}`,
    description: `The typical lowest in-stock US store price of ${r.boxes.length} booster boxes in ${r.games.length} trading card games on ${r.through}, with the change since ${r.before}. Store prices only.`,
    url: `${SITE_URL}${REPORT_PATH}`,
    license: OPEN_LICENCE_URL,
    isAccessibleForFree: true,
    creator: { "@type": "Organization", name: SITE.name, url: SITE_URL },
    dateModified: r.through,
    temporalCoverage: `${r.before}/${r.through}`,
    spatialCoverage: "United States",
    distribution: [{ "@type": "DataDownload", encodingFormat: "text/csv", contentUrl: `${SITE_URL}${REPORT_CSV}` }],
  };
  return (
    <article className="flex max-w-4xl flex-col gap-10">
      <JsonLd data={dataset} />
      <div>
        <h1 className="page-h1">Booster box prices in {month}: what rose and what fell</h1>
        <p className="mt-3 max-w-3xl" data-answer="">{reportLead(r, day, SITE.name, usd)}</p>
        <p className="mt-2 max-w-3xl text-sm text-muted">
          {r.compared} boxes had a price on both {before} and {day}: {r.up} rose by 1% or more, {r.down} fell and {r.compared - r.up - r.down} stayed put.
          {inBlackFridayWeek(r.before) ? ` ${before} was in the Black Friday sales, when many shops had cut their prices.` : ""}{" "}
          <a className="link" href={REPORT_CSV}>Download every box (CSV)</a>
        </p>
        <TitleAds />
      </div>

      <section aria-labelledby="games">
        <h2 id="games" className="sec-h2 mb-3">What a booster box costs in each card game</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr>
                <th scope="col" className="py-2 pr-3">Game</th>
                <th scope="col" className="py-2 pr-3 text-right">Typical box</th>
                <th scope="col" className="py-2 pr-3 text-right">{BACK_DAYS} days</th>
                <th scope="col" className="hidden py-2 pr-3 text-right sm:table-cell">Boxes on sale</th>
                <th scope="col" className="py-2">Newest box in stock, cheapest store</th>
              </tr>
            </thead>
            <tbody>
              {r.games.map((g) => (
                <tr key={g.line.id} className="border-t border-line align-top">
                  <th scope="row" className="py-2.5 pr-3 font-semibold"><Link className="hover:underline" href={`/games/${g.line.slug}`}>{g.line.short}</Link></th>
                  <td className="py-2.5 pr-3 text-right tabular-nums"><b>{money(g.typical)}</b></td>
                  <td className={`py-2.5 pr-3 text-right tabular-nums ${g.pct == null ? "" : tone(g.pct)}`}>{g.pct == null ? none : Math.abs(g.pct) < 0.05 ? "0.0%" : pct(g.pct)}</td>
                  <td className="hidden py-2.5 pr-3 text-right tabular-nums sm:table-cell">{g.boxes}</td>
                  <td className="py-2.5">{g.newest ? <><Link className="hover:underline" href={`/card/${g.newest.p.slug}`}>{shortName(g.newest.p.name)}</Link> <span className="whitespace-nowrap tabular-nums text-muted">{money(g.newest.cents)}</span></> : none}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 max-w-3xl text-sm text-muted">
          The typical box is the middle one of a game&apos;s released sets still on sale, old sets included, so it can sit well above the newest box. US dollars, before shipping and tax.
        </p>
      </section>

      <section className="grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-8">
        <Movers title={`Rose most in ${BACK_DAYS} days`} rows={r.risers} />
        <Movers title={`Fell most in ${BACK_DAYS} days`} rows={r.fallers} />
      </section>

      {r.beat && (
        <section className="max-w-3xl">
          <h2 className="sec-h2">Is a store cheaper than TCGplayer?</h2>
          <p className="mt-3">
            On {day}, a US store asked less than TCGplayer&apos;s market price for <b>{r.beat.share}%</b> of {r.beat.compared.toLocaleString("en-US")} sealed products worth US$10 or more
            {r.beat.saving != null ? <>, by a middle saving of <b>{r.beat.saving}%</b></> : null}. <Link className="link" href="/tools/deal-finder">See every product a store sells for less</Link>
          </p>
        </section>
      )}

      <section className="max-w-3xl" aria-labelledby="method">
        <h2 id="method" className="sec-h2">How the figures are made</h2>
        <div className="mt-3 flex flex-col gap-3 text-muted">
          <p>
            Every day we record the cheapest in-stock price of each box at the US stores we read. A box&apos;s price here is the middle one of {WINDOW_DAYS} days, so a price that stood for a day does not move it, and it
            needs {MIN_DAYS} days in stock. A game&apos;s change is the middle of its boxes&apos; own changes, and needs {MIN_COMPARED} boxes with a price on both dates.
          </p>
          <p>
            One standard booster box per released set: no cases, collector or premium versions, deck displays or pre-orders. A box is named as a rise or a fall only when {MIN_STORES_NAMED} or more stores have it.
            The prices come from stores alone; eBay and Amazon are not used. More in <Link className="link" href="/methodology">how our prices work</Link>.
          </p>
        </div>
      </section>

      <section className="max-w-3xl">
        <h2 className="sec-h2">Quote it freely</h2>
        <p className="mt-3 text-muted">
          Use any figure, table or the <a className="link" href={REPORT_CSV}>CSV file</a> in an article, a video or a post, with a link to this page ({OPEN_LICENCE}). It is redone every day, so give the date. Suggested credit:
        </p>
        <p className="mt-3 break-words rounded-lg border border-line p-3 text-sm">{citation}</p>
        <p className="mt-3 text-sm"><Link className="link" href="/movers">Every price mover</Link> · <Link className="link" href="/booster-box-index">What the same box costs in other countries</Link> · <Link className="link" href="/data">Free price data</Link></p>
      </section>
    </article>
  );
}
