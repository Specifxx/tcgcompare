import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "@/components/Link";
import { canon } from "@/lib/site";
import { buildReport } from "@/lib/data-product/reports";
import { FullReport } from "@/components/data/FullReport";

// One report's free preview, one CDN copy a day (next.config.js CDN_PAGES); the paid part loads in the browser from
// /api/data/v1/report/<id> with the buyer's pass or key, so the page itself never reads the request.
export const dynamic = "force-dynamic";

export function generateMetadata({ params }: { params: { id: string } }): Metadata {
  const r = buildReport(params.id);
  if (!r) return { title: "Report not found", robots: { index: false } };
  return { title: r.title, description: `${r.title}: ${r.tracked.toLocaleString("en-US")} sealed products tracked at independent stores in six markets. Free preview; full report US$15.`, ...canon(`/data/reports/${r.id}`) };
}

const pct = (v: number | null) => (v == null ? "n/a" : `${v > 0 ? "+" : ""}${v.toFixed(1)}%`);

export default function ReportPage({ params }: { params: { id: string } }) {
  const r = buildReport(params.id);
  if (!r) notFound();
  const us = r.markets.find((m) => m.market === "US");
  return (
    <article className="flex max-w-3xl flex-col gap-6">
      <header className="flex flex-col gap-2">
        <p className="text-xs font-bold uppercase tracking-wide text-muted"><Link className="link" href="/data/reports">Market reports</Link></p>
        <h1 className="font-display text-3xl font-black">{r.title}</h1>
        <p className="text-muted">
          {r.from} to {r.to}{r.partial ? " (month to date, updated daily until the month ends)" : ""}. {r.tracked.toLocaleString("en-US")} sealed products, cheapest in-stock independent store price per market,
          {" "}{r.spikes.toLocaleString("en-US")} spike days left out.
        </p>
      </header>

      <section className="card-surface flex flex-col gap-2 p-4">
        <h2 className="text-lg font-bold">Free preview</h2>
        {us ? (
          <p className="text-sm">
            In US stores, {us.compared.toLocaleString("en-US")} products had a price at both ends of the period: {us.up.toLocaleString("en-US")} rose, {us.down.toLocaleString("en-US")} fell, median move {pct(us.medianPct)}.
            {" "}{us.restocks} restocks and {us.sellouts} sell-outs.
          </p>
        ) : (
          <p className="text-sm">No US store prices in this period.</p>
        )}
        {r.risers.length > 0 && (
          <p className="text-sm">
            Biggest US riser: <Link className="link" href={r.risers[0].url.replace("https://tcgprices.app", "")}>{r.risers[0].name}</Link> ({pct(r.risers[0].pct)}). The full report lists the top 25 each way.
          </p>
        )}
        <p className="text-sm text-muted">Markets covered: {r.markets.map((m) => `${m.market} ${m.tracked}`).join(", ")}.</p>
      </section>

      <FullReport id={r.id} title={r.title} />

      <p className="text-xs text-muted">
        Stores only: no TCGplayer, eBay or Amazon price is used. Prices stay in each market&apos;s own currency. <Link className="link" href="/data/pricing">About the data</Link>.
      </p>
    </article>
  );
}
