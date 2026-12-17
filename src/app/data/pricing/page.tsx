import type { Metadata } from "next";
import Link from "@/components/Link";
import { canon } from "@/lib/site";
import { SITE } from "@/site.config";
import { BuyData } from "@/components/data/BuyData";
import { dataGames, dataProducts } from "@/lib/data-product/dataset";
import { historyThrough } from "@/lib/data";
import { DAILY_CALLS } from "@/lib/data-product/keys";

// TCG Prices Data (owner, 2026-12-17; DECISIONS.md "TCG Prices Data"): the paid tiers. Prices are the owner's card.
export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Sealed TCG price history API and data plans",
  description: "Daily store-price history for sealed trading card product across 31 games and six markets, cleaned of spikes, as an API and CSV. Free tier, Analyst US$19 a month, Pro US$79 a month.",
  ...canon("/data/pricing"),
};

const PLANS = [
  {
    name: "Free",
    price: "US$0",
    per: "",
    points: ["Today's cheapest store price per product and market (CSV and JSON)", "The daily Sealed Price Index", "Product list with latest clean prices", "CC BY 4.0: any use, with a credit link", "Fair use, about 100 calls a day"],
    cta: null as null | "analyst" | "pro",
  },
  {
    name: "Analyst",
    price: "US$19",
    per: "a month",
    points: ["Everything in Free", "Daily price history per product and market, raw and cleaned, every day labelled", "History CSV per game (gzip)", `${DAILY_CALLS.analyst.toLocaleString("en-US")} API calls a day`, "Internal use; publish charts and figures with a credit"],
    cta: "analyst" as const,
  },
  {
    name: "Pro",
    price: "US$79",
    per: "a month",
    points: ["Everything in Analyst", "All games in one bulk history file", `${DAILY_CALLS.pro.toLocaleString("en-US")} API calls a day`, "Commercial use inside your own app, site or service", "Priority email answers"],
    cta: "pro" as const,
  },
];

export default function PricingPage() {
  const games = dataGames();
  const n = dataProducts().length;
  const through = new Date(historyThrough() * 86_400_000).toISOString().slice(0, 10);
  return (
    <article className="flex max-w-4xl flex-col gap-8">
      <header className="flex flex-col gap-2">
        <p className="text-xs font-bold uppercase tracking-wide text-muted">{SITE.name} Data</p>
        <h1 className="font-display text-3xl font-black">Sealed trading card price history, as data</h1>
        <p className="text-muted">
          What independent stores actually charge for booster boxes, ETBs, decks, tins and collections: {n.toLocaleString("en-US")} sealed products, {games.length} games, six markets (US, UK, Canada,
          Australia, Europe, Singapore), one point per day, cleaned of spikes and labelled. For collection apps, price trackers, store owners, YouTubers and analysts. Data through {through}.
        </p>
      </header>

      <section className="grid gap-4 md:grid-cols-3">
        {PLANS.map((p) => (
          <div key={p.name} className="card-surface flex flex-col gap-3 p-4">
            <h2 className="text-lg font-bold">{p.name}</h2>
            <div>
              <span className="text-3xl font-black">{p.price}</span> <span className="text-sm text-muted">{p.per}</span>
            </div>
            <ul className="flex-1 list-disc pl-5 text-sm">
              {p.points.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
            {p.cta ? <BuyData tier={p.cta} label={`Get ${p.name}`} /> : <Link className="btn-soft text-center" href="/data">Use the free data</Link>}
          </div>
        ))}
      </section>

      <section className="card-surface flex flex-col gap-2 p-4">
        <h2 className="text-lg font-bold">One-off market reports, US$15</h2>
        <p className="text-sm">
          A month of one game&apos;s sealed market in one page: how many products rose and fell in each market, the 25 biggest risers and fallers in US stores, restocks and sell-outs, and moves by
          product type. <Link className="link" href="/data/reports">See the reports and a free preview of each</Link>.
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-bold">What the data is, and what it is not</h2>
        <ul className="list-disc pl-5 text-sm">
          <li>The cheapest in-stock, non-pre-order price at an independent store, read once a day from the store&apos;s public catalogue and matched to the exact product by TCGplayer product id.</li>
          <li>Every price is in the market&apos;s own currency. Nothing is converted.</li>
          <li><strong>Stores only.</strong> No TCGplayer market price, no eBay price, no Amazon price: those belong to their owners and are not ours to sell.</li>
          <li>No store names or links in the data. No personal information of any kind, ever.</li>
          <li>Each day keeps its raw price. Prices under 60% or over 167% of the 15-day median that vanish within three days are flagged <code>spike</code> and left out of the clean value: usually a wrong listing or a one-off.</li>
          <li>History starts 16 November 2026 for most products and grows by a day every day. Nothing is back-filled or estimated.</li>
        </ul>
      </section>

      <section className="flex flex-col gap-2 text-sm">
        <h2 className="text-lg font-bold">Questions</h2>
        <p><strong>How do I pay and get my key?</strong> Card checkout by Stripe. Your key shows the moment you pay. No account to make.</p>
        <p><strong>Can I cancel?</strong> Any time. <Link className="link" href="/contact">Write to us</Link> and it ends at the close of the month you paid for.</p>
        <p><strong>Do you sell data about your users?</strong> No. We sell prices, never people.</p>
        <p><strong>Need something else?</strong> Another market, a custom feed, a one-time backfile: <Link className="link" href="/contact">ask us</Link>.</p>
      </section>
    </article>
  );
}
