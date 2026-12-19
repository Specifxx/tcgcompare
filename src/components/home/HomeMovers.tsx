import Link from "@/components/Link";
import { featureMin, hotInputs, setById } from "@/lib/data";
import { dayLabel, hotChart, hotDrops, latestDay } from "@/lib/hot100";
import { imageAt } from "@/lib/image";
import { money, pct } from "@/lib/format";
import { shortName } from "@/lib/names";
import type { Product } from "@/lib/site-types";
import { Row } from "./Store";

// This week's winners and losers on the home page (owner, 2026-12-19: MTGStocks' habit loop, "Hubs + weekly movers + Reddit"):
// the Hot 100's top five risers and the five biggest drops, same seven days and same history (lib/hot100.ts), each row a link to
// its product. The full weekly post is /hot-100, which the Friday email and Discord roundup carry. Nothing is fetched.

const TAKE = 5;

export interface HomeMove {
  item: Product;
  cents: number;
  change: number;
}

export function homeMovers(): { day: number; up: HomeMove[]; down: HomeMove[] } | null {
  const inputs = hotInputs();
  const day = latestDay(inputs);
  if (day == null) return null;
  const minCents = Math.max(300, featureMin());
  const up = hotChart(inputs, day, { max: TAKE, minCents }).rows;
  const down = hotDrops(inputs, day, { max: TAKE, minCents });
  // Fewer than three moves either way is not a story: leave the row out rather than show a thin list.
  if (up.length < 3 || down.length < 3) return null;
  return { day, up, down };
}

export function HomeMovers() {
  const m = homeMovers();
  if (!m) return null;
  return (
    <Row id="movers-h" kicker="Price movers" title="This week's winners and losers" href="/hot-100" linkLabel="The full Hot 100">
      <p className="-mt-1 mb-5 text-sm text-muted">TCGplayer market price, week to {dayLabel(m.day)}.</p>
      <div className="grid gap-4 md:grid-cols-2" data-home-movers>
        <MoveList label="Biggest risers" rows={m.up} />
        <MoveList label="Biggest drops" rows={m.down} />
      </div>
    </Row>
  );
}

function MoveList({ label, rows }: { label: string; rows: HomeMove[] }) {
  return (
    <div className="card p-3 sm:p-4">
      <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>
      <ol>
        {rows.map((r) => {
          const img = r.item.image ? imageAt(r.item.image, "200w") : null;
          const set = setById(r.item.setId)?.name;
          return (
            <li key={r.item.id} className="border-t border-line first:border-t-0">
              <Link href={`/card/${r.item.slug}`} className="group flex items-center gap-3 py-2 text-sm">
                <span className="plate h-10 w-10 shrink-0">
                  {img && <img src={img} alt={shortName(r.item.name)} width={40} height={40} className="h-full w-full object-contain p-0.5" loading="lazy" decoding="async" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold group-hover:text-brand">{shortName(r.item.name)}</span>
                  {set && <span className="block truncate text-xs text-faint">{set}</span>}
                </span>
                <span className="tabular shrink-0 text-muted">{money(r.cents)}</span>
                <span className={`tabular w-16 shrink-0 text-right font-semibold ${r.change >= 0 ? "text-up" : "text-down"}`}>{pct(r.change)}</span>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
