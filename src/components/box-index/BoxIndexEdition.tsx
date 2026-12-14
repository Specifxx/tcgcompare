import Link from "@/components/Link";
import { SITE } from "@/site.config";
import {
  BOX_INDEX_PATH, BOX_MARKET_NAME, BOX_MARKETS, BOX_TAX, beforeTax, extremes, indexOf, usdOf, GUARD_HIGH, GUARD_LOW,
  type Box, type BoxEdition, type BoxMarket,
} from "@/lib/box-index";

// One frozen edition of the Booster Box Index (lib/box-index.ts). Reads only the edition it is given. Every ≈ figure is
// labelled and sits beside the store's own local price.
const longDate = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const money = (cents: number, cur: string) => new Intl.NumberFormat("en-US", { style: "currency", currency: cur}).format(cents / 100).replace(/\.00$/, "");
const label = (m: BoxMarket) => (m === "US" || m === "CA" ? "shelf price before sales tax" : BOX_TAX[m] ? `VAT/GST included` : "VAT included, rate varies by country");

export function lede(e: BoxEdition): string {
  const nz = indexOf(e.boxes, "NZ", e.fx.perUsd) ?? 100;
  return `The same booster box typically cost ${Math.round(nz - 100)}% more in New Zealand than in the US on ${longDate(e.priceDate)}: the cheapest in-stock store price of ${e.boxes.length} identical boxes in seven markets, compared at European Central Bank exchange rates.`;
}

function Row({ b, e }: { b: Box; e: BoxEdition }) {
  const usd = Object.fromEntries(BOX_MARKETS.map((m) => [m, usdOf(b.prices[m].cents, b.prices[m].currency, e.fx.perUsd)!])) as Record<BoxMarket, number>;
  const lo = BOX_MARKETS.reduce((a, m) => (usd[m] < usd[a] ? m : a));
  const hi = BOX_MARKETS.reduce((a, m) => (usd[m] > usd[a] ? m : a));
  return (
    <tr className="border-t border-line align-top">
      <td className="py-2 pr-3">
        {b.slug ? <Link className="link font-semibold" href={`/card/${b.slug}`}>{b.name}</Link> : <span className="font-semibold">{b.name}</span>}
        <div className="text-xs text-muted">{b.game}</div>
      </td>
      {BOX_MARKETS.map((m) => (
        <td key={m} className={`whitespace-nowrap py-2 pr-3 text-right tabular-nums ${m === lo ? "font-bold text-open" : m === hi ? "text-down" : ""}`} title={b.prices[m].store}>
          {money(b.prices[m].cents, b.prices[m].currency)}
          <div className="text-xs text-muted">≈ US${Math.round(usd[m]).toLocaleString("en-US")}</div>
        </td>
      ))}
    </tr>
  );
}

function Table({ boxes, e }: { boxes: Box[]; e: BoxEdition }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[56rem] text-sm">
        <thead>
          <tr className="text-left text-xs text-muted">
            <th className="py-1 pr-3">Booster box</th>
            {BOX_MARKETS.map((m) => <th key={m} className="py-1 pr-3 text-right">{BOX_MARKET_NAME[m]}</th>)}
          </tr>
        </thead>
        <tbody>{boxes.map((b) => <Row key={b.id} b={b} e={e} />)}</tbody>
      </table>
    </div>
  );
}

export function BoxIndexEdition({ e, latest, older }: { e: BoxEdition; latest: boolean; older: BoxEdition[] }) {
  const fx = e.fx.perUsd;
  const idx = Object.fromEntries(BOX_MARKETS.map((m) => [m, indexOf(e.boxes, m, fx) ?? 100])) as Record<BoxMarket, number>;
  const order = [...BOX_MARKETS].sort((a, b) => idx[a] - idx[b]);
  const top = Math.max(...order.map((m) => idx[m]));
  const games = [...new Set(e.boxes.map((b) => b.game))];
  const byGame = games.map((g) => {
    const bs = e.boxes.filter((b) => b.game === g);
    return { g, n: bs.length, idx: Object.fromEntries(BOX_MARKETS.map((m) => [m, indexOf(bs, m, fx) ?? 100])) as Record<BoxMarket, number> };
  });
  const cheap = extremes(e.boxes, fx, "low");
  const dear = extremes(e.boxes, fx, "high");
  const count = (c: Partial<Record<BoxMarket, number>>) =>
    Object.entries(c).sort((a, b) => b[1]! - a[1]!).map(([m, n]) => `${BOX_MARKET_NAME[m as BoxMarket]} ${n}`).join(", ");
  const featured = e.boxes.filter((b) => !/japan/i.test(b.game)).sort((a, b) => b.prices.US.cents - a.prices.US.cents);
  const rest = e.boxes.filter((b) => !featured.includes(b));
  const rates = BOX_MARKETS.filter((m) => m !== "US").map((m) => `1 US$ = ${fx[e.boxes[0].prices[m].currency]} ${e.boxes[0].prices[m].currency}`).join(", ");
  return (
    <article className="flex max-w-5xl flex-col gap-8">
      <header className="flex flex-col gap-2">
        <p className="text-sm text-muted">
          <Link className="link" href={BOX_INDEX_PATH}>Booster Box Index</Link> · {latest ? "latest edition" : `edition of ${longDate(e.published)}`} · free to quote with a link to {SITE.name}
        </p>
        <h1 className="font-display text-3xl font-black">{e.title}</h1>
        <p className="text-muted">{lede(e)}</p>
      </header>

      <section className="flex flex-col gap-2" aria-labelledby="bbi-index">
        <h2 id="bbi-index" className="text-lg font-bold">What the same box costs, US = 100</h2>
        <div className="flex flex-col">
          {order.map((m) => {
            const t = beforeTax(idx[m], m);
            return (
              <div key={m} className="flex flex-col gap-1 border-b border-line py-2">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-semibold">{BOX_MARKET_NAME[m]}</span>
                  <b className="text-xl tabular-nums">{Math.round(idx[m])}</b>
                </div>
                <div className="h-5 w-full bg-surface"><div className={`h-full ${m === "US" ? "bg-muted" : idx[m] >= 115 ? "bg-down" : "bg-brand"}`} style={{ width: `${(idx[m] / top) * 100}%` }} /></div>
                <span className="text-xs text-muted">{t != null ? `≈ ${Math.round(t)} with the ${BOX_TAX[m]!.rate}% ${BOX_TAX[m]!.name} taken out` : label(m)}</span>
              </div>
            );
          })}
        </div>
        <p className="text-sm text-muted">
          Cheapest market, box by box: {count(cheap)}. Dearest: {count(dear)}.
        </p>
      </section>

      <section className="flex flex-col gap-2" aria-labelledby="bbi-games">
        <h2 id="bbi-games" className="text-lg font-bold">By game</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="text-left text-xs text-muted"><th className="py-1 pr-3">Game</th><th className="py-1 pr-3 text-right">Boxes</th>{BOX_MARKETS.map((m) => <th key={m} className="py-1 pr-3 text-right">{m}</th>)}</tr></thead>
            <tbody>
              {byGame.map(({ g, n, idx: gi }) => (
                <tr key={g} className="border-t border-line">
                  <td className="py-1 pr-3">{g}</td>
                  <td className="py-1 pr-3 text-right tabular-nums">{n}</td>
                  {BOX_MARKETS.map((m) => <td key={m} className="py-1 pr-3 text-right tabular-nums">{Math.round(gi[m])}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="flex flex-col gap-2" aria-labelledby="bbi-boxes">
        <h2 id="bbi-boxes" className="text-lg font-bold">Box by box</h2>
        <p className="text-sm text-muted">
          The cheapest in-stock store price in each market, in the store&apos;s own currency, with an approximate US dollar figure under it. Green: the cheapest market for that box; red: the dearest. Hover a price for the store.
        </p>
        <Table boxes={featured} e={e} />
        {rest.length ? (
          <details>
            <summary className="cursor-pointer py-2 font-semibold">The other {rest.length} boxes</summary>
            <Table boxes={rest} e={e} />
          </details>
        ) : null}
      </section>

      <section className="flex flex-col gap-2 text-sm" aria-labelledby="bbi-method">
        <h2 id="bbi-method" className="text-lg font-bold">How it is measured</h2>
        <ul className="flex list-disc flex-col gap-1 pl-5">
          <li>Every row is one TCGplayer product, matched at each store by that product&apos;s id, never by its title. Prices read {longDate(e.priceDate)}.</li>
          <li>The cheapest in-stock price at an independent store in that market. No eBay, Amazon or TCGplayer price, no pre-orders. Listings whose link names a half box, an 18-pack box, a case or another language are left out. So is a box with any price under {Math.round(GUARD_LOW * 100)}% or over {Math.round(GUARD_HIGH * 100)}% of its own median across the seven markets.</li>
          <li>Only boxes priced in all seven markets count ({e.boxes.length} this edition). The index is the median, over those boxes, of each box&apos;s price against its US price.</li>
          <li>&ldquo;≈&rdquo; figures use the {e.fx.source} of {longDate(e.fx.date)} ({rates}). This report is the one place {SITE.name} converts a price, and only to compare markets.</li>
          <li>Tax is not the same everywhere: UK, euro-area, Australian, New Zealand and Singapore prices include VAT or GST; US and Canadian shelf prices are before sales tax. Postage is not included.</li>
          <li>New Zealand and Singapore usually have two or three stores with a given box in stock, against about sixteen in the US and Canada, so one store can set the price there. New Zealand prices come from the store data of our sister sites.</li>
        </ul>
        {e.corrections.length ? (
          <div><h3 className="font-bold">Corrections</h3><ul className="list-disc pl-5">{e.corrections.map((c) => <li key={c.date + c.text}>{longDate(c.date)}: {c.text}</li>)}</ul></div>
        ) : null}
        <p className="text-muted">Published {longDate(e.published)}. This edition never changes.{older.length ? " Earlier editions: " : ""}
          {older.map((o, i) => <span key={o.id}>{i ? ", " : ""}<Link className="link" href={`${BOX_INDEX_PATH}/${o.id}`}>{o.title}</Link></span>)}
        </p>
      </section>
    </article>
  );
}
