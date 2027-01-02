"use client";
// The boards of /market in the visitor's own market, and the shop price beside a release on /releases. The page is one copy for
// everyone: the HTML carries the US, and the browser draws the visitor's market (ClientPrefs.tsx).
import Link from "@/components/Link";
import { money, pct } from "@/lib/format";
import { imageAt } from "@/lib/image";
import type { BoardItem, BoardSet, MarketView, ShopPrice } from "@/lib/market-data";
import { marketIn } from "@/lib/market-board";
import type { Market } from "@/lib/site-types";
import { useMarket } from "../ClientPrefs";

const stores = (n: number) => `${n} store${n === 1 ? "" : "s"}`;

/** "From £112.00 · 4 stores", or that no shop has it, in the visitor's market. */
export function FromShops({ name, prices }: { name: string; prices: Partial<Record<Market, ShopPrice>> }) {
  const { market } = useMarket();
  const p = prices[market];
  return (
    <p className="mt-1 text-sm text-muted">
      {p ? <>{name} from <strong className="tabular text-ink">{money(p.cents, p.currency)}</strong> · {stores(p.stores)}</> : <>{name}: no shop we check in {marketIn(market)} has it open yet</>}
    </p>
  );
}

function Change({ value }: { value: number | null }) {
  if (value == null) return <span className="text-xs text-muted">new this week</span>;
  if (value === 0) return <span className="text-xs text-muted">no change</span>;
  return <span className={`tabular whitespace-nowrap text-xs font-semibold ${value > 0 ? "text-up" : "text-down"}`}>{pct(value)}</span>;
}

function Items({ items }: { items: BoardItem[] }) {
  return (
    <ol className="grid gap-3 md:grid-cols-2">
      {items.map((i) => (
        <li key={i.slug} className="min-w-0">
          <Link href={`/card/${i.slug}`} className="card-surface flex min-w-0 items-center gap-3 p-3 hover:border-brand/60">
            {i.image ? <img src={imageAt(i.image, "200w")!} alt={i.name} width={56} height={56} loading="lazy" decoding="async" className="h-14 w-14 shrink-0 rounded-lg bg-white object-contain p-1" /> : null}
            <span className="min-w-0 flex-1">
              <span className="block font-semibold leading-snug">{i.name}</span>
              <span className="flex flex-wrap items-center gap-x-2 text-sm text-muted">
                <span>From <strong className="tabular text-ink">{money(i.cents, i.currency)}</strong> · {stores(i.stores)}</span>
                <Change value={i.pct} />
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

export function MarketTiles({ by, next }: { by: Record<Market, MarketView>; next: { date: string; name: string } | null }) {
  const { market } = useMarket();
  const v = by[market];
  const tiles = [
    { k: "Products in stock", v: String(v.inStock), sub: `of ${v.tracked} we track`, href: "/sealed" },
    ...(v.tally
      ? [
          { k: "Cheaper than a week ago", v: String(v.tally.cheaper), sub: `of ${v.tally.compared} compared`, href: "#moves" },
          { k: "Dearer than a week ago", v: String(v.tally.dearer), sub: `${v.tally.level} about the same`, href: "#moves" },
        ]
      : []),
    ...(next ? [{ k: "Next release", v: next.date, sub: next.name, href: "/releases" }] : []),
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {tiles.map((t) => (
        <div key={t.k} className="card-surface relative p-4">
          <dt className="text-sm text-muted"><Link href={t.href} className="after:absolute after:inset-0 hover:underline">{t.k}</Link></dt>
          <dd className="tabular mt-1 text-2xl font-bold text-ink sm:text-3xl">{t.v}</dd>
          <dd className="mt-0.5 text-xs text-muted">{t.sub}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Each set: its box and the two other products most sets have. Price beside its label on a phone, a table from md. */
export function SetBoard({ types, sets, by }: { types: string[]; sets: BoardSet[]; by: Record<Market, MarketView> }) {
  const { market } = useMarket();
  const rows = sets.map((s, i) => ({ s, r: by[market].rows[i] })).filter((x) => x.r?.cells.some(Boolean));
  if (!rows.length) return <p className="text-muted">No set has a shop price in {marketIn(market)} right now. <Link className="link" href="/sealed">All sealed prices</Link></p>;
  return (
    <div className="card-surface overflow-hidden">
      <table className="w-full text-sm">
        <thead className="hidden border-b border-line text-left text-xs text-muted md:table-header-group">
          <tr>
            <th scope="col" className="px-4 py-2.5 font-semibold">Set</th>
            {types.map((t) => <th key={t} scope="col" className="px-3 py-2.5 font-semibold">{t}</th>)}
            <th scope="col" className="px-4 py-2.5 text-right font-semibold">In stock</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map(({ s, r }) => (
            <tr key={s.slug} className="block px-4 py-3 md:table-row md:p-0">
              <th scope="row" className="block text-left font-semibold md:table-cell md:px-4 md:py-3">
                <span className="flex items-center gap-3">
                  {s.image ? <img src={imageAt(s.image, "200w")!} alt={`${s.name} sealed product`} width={48} height={48} loading="lazy" decoding="async" className="h-12 w-12 shrink-0 rounded-lg bg-white object-contain p-1" /> : null}
                  <span className="min-w-0">
                    {s.game && <span className="block text-xs font-medium text-muted">{s.game}</span>}
                    <Link href={`/sets/${s.slug}`} className="hover:underline">{s.name}</Link>
                    {s.upcoming && <span className="tag ml-2">Pre-order</span>}
                  </span>
                </span>
              </th>
              {r!.cells.map((c, i) => (
                <td key={types[i]} className={`${c ? "flex" : "hidden"} items-center justify-between gap-3 py-1.5 md:table-cell md:px-3 md:py-3`}>
                  <span className="shrink-0 text-muted md:hidden">{types[i]}</span>
                  {c ? (
                    <Link href={`/card/${c.slug}`} className="inline-flex flex-wrap items-center justify-end gap-x-2 hover:underline md:flex-col md:items-start">
                      <span className="tabular font-semibold text-ink">From {money(c.cents, c.currency)}</span>
                      <span className="flex items-center gap-x-1.5 text-xs text-muted"><Change value={c.pct} /> · {stores(c.stores)}</span>
                    </Link>
                  ) : (
                    <span className="text-muted">—</span>
                  )}
                </td>
              ))}
              <td className="flex items-center justify-between gap-3 pt-1.5 md:table-cell md:px-4 md:py-3 md:text-right">
                <span className="text-muted md:hidden">In stock</span>
                <span className="tabular">{r!.inStock} of {r!.products}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The week's moves and what came back, each block only when it has something in it. */
export function WeekLists({ by, h2 }: { by: Record<Market, MarketView>; h2: string }) {
  const { market } = useMarket();
  const v = by[market];
  return (
    <>
      <section id="moves" className="scroll-mt-24">
        <h2 className={h2}>Biggest moves this week</h2>
        {v.moves.length ? <Items items={v.moves} /> : <p className="text-sm text-muted">No product two or more shops have in {marketIn(market)} changed by 1% or more this week.</p>}
      </section>
      {v.back.length > 0 && (
        <section>
          <h2 className={h2}>In stock again</h2>
          <p className="-mt-2 mb-3 text-sm text-muted">No shop we check had these on an earlier day this week.</p>
          <Items items={v.back} />
        </section>
      )}
    </>
  );
}
