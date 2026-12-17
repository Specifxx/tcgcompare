import type { Metadata } from "next";
import Link from "@/components/Link";
import { canon } from "@/lib/site";
import { reportGames, reportMonths } from "@/lib/data-product/reports";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Sealed TCG market reports by game and month",
  description: "One-page monthly reports on sealed trading card prices at independent stores: risers, fallers, restocks and sell-outs per game and market. Free preview, US$15 each.",
  ...canon("/data/reports"),
};

const monthName = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

export default function Reports() {
  const months = reportMonths().reverse();
  const games = reportGames();
  return (
    <article className="flex max-w-3xl flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-3xl font-black">Sealed market reports</h1>
        <p className="text-muted">
          One game, one month, one page: how store prices of sealed product moved in each market, the 25 biggest risers and fallers in US stores, restocks and sell-outs, and moves by product type.
          Built from our own daily store prices, cleaned of spikes. Every report has a free preview; the full report is US$15, or included with an <Link className="link" href="/data/pricing">Analyst or Pro plan</Link>.
        </p>
      </header>
      {months.map((m) => (
        <section key={m} className="flex flex-col gap-2">
          <h2 className="text-lg font-bold">{monthName(m)}</h2>
          <ul className="grid gap-1 sm:grid-cols-2">
            {games.map((g) => (
              <li key={g.slug}>
                <Link className="link" href={`/data/reports/${g.slug}-${m}`}>{g.name}</Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </article>
  );
}
