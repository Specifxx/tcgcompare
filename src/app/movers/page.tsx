import { RegionLine } from "@/components/RegionLine";
import { TitleAds } from "@/components/TitleAds";
import { PremiumLine } from "@/components/plans/PremiumLine";
import type { Metadata } from "next";
import Link from "@/components/Link";
import { SITE } from "@/site.config";
import { movers, type Mover } from "@/lib/data";
import { money, pct } from "@/lib/format";
import { shortName } from "@/lib/names";
import { MoversTable, type MoverTableRow } from "@/components/MoversTable";
import { ShareButton } from "@/components/ShareButton";
import { AnswerParts } from "@/components/AnswerLine";
import { moversLine } from "@/lib/home-line";

export const revalidate = 86400; // data only changes with a release (DECISIONS.md, "Vercel cost")
export const metadata: Metadata = {
  title: `${SITE.gameShort} price movers — biggest risers and fallers`,
  description: `The ${SITE.game} cards whose prices moved most this week and this month, from daily TCGplayer market prices.`,
  // No `images` key: the sibling opengraph-image.tsx (this week's movers) is the preview.
  alternates: { canonical: "/movers" },
  openGraph: { type: "website", siteName: SITE.name, url: "/movers" },
  twitter: { card: "summary_large_image" },
};

export default function Movers() {
  const w = movers(7, 300);
  const mo = movers(30, 300);
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <h1 className="page-h1">{SITE.gameShort} price movers</h1>
        {w.up.length > 0 && <p className="max-w-3xl text-muted" data-answer=""><AnswerParts parts={moversLine(w)} /></p>}
        <RegionLine />
        <TitleAds />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm"><Link className="link" href="/hot-100">This week&apos;s {SITE.gameShort} Hot 100 →</Link></p>
          <ShareButton path="/movers" name={`${SITE.gameShort} price movers`} medium="movers" text={`This week's biggest ${SITE.gameShort} price moves, from daily TCGplayer market prices`} />
        </div>
      </div>
      <MoversTable rows={tableRows(w, mo)} noun="products" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <List title="Risers this week" rows={w.up} />
        <List title="Fallers this week" rows={w.down} />
        <List title="Risers this month" rows={mo.up} />
        <List title="Fallers this month" rows={mo.down} />
      </div>
      <PremiumLine at="movers" />
      <p className="text-xs text-muted">Products worth $3 or more. Based on TCGplayer market price, recorded daily.</p>
    </div>
  );
}

function List({ title, rows }: { title: string; rows: ReturnType<typeof movers>["up"] }) {
  return (
    <section className="card-surface p-4">
      <h2 className="mb-2 text-lg font-bold">{title}</h2>
      {!rows.length && <p className="text-sm text-muted">Not enough history yet — movers appear after the first week of daily prices.</p>}
      <ol>
        {rows.slice(0, 25).map((r, i) => (
          <li key={r.p.id} className="flex items-center justify-between gap-2 border-t border-ink-800 py-1.5 text-sm">
            <span className="w-6 text-muted">{i + 1}</span>
            <Link className="min-w-0 flex-1 truncate hover:underline" href={`/card/${r.p.slug}`}>{shortName(r.p.name)}</Link>
            <span className="tabular-nums">{money(r.cents)}</span>
            <span className={`w-16 text-right tabular-nums ${r.change >= 0 ? "text-up" : "text-down"}`}>{pct(r.change)}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

// The four lists' rows merged per product, with both its 7-day and 30-day change,
// for the searchable % sort (visitor feedback, 2026-11-18). Same rows, no new data.
function tableRows(w: { up: Mover[]; down: Mover[] }, mo: { up: Mover[]; down: Mover[] }): MoverTableRow[] {
  const byId = new Map<string, MoverTableRow>();
  const add = (r: Mover, key: "d7" | "d30") => {
    const id = String(r.p.id);
    const row = byId.get(id) ?? { id, slug: r.p.slug, name: shortName(r.p.name), cents: r.cents, d7: null, d30: null };
    row[key] = r.change;
    byId.set(id, row);
  };
  for (const r of [...w.up, ...w.down]) add(r, "d7");
  for (const r of [...mo.up, ...mo.down]) add(r, "d30");
  return [...byId.values()];
}
