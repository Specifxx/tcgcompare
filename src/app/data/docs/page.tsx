import type { Metadata } from "next";
import Link from "@/components/Link";
import { canon } from "@/lib/site";
import { DATA_NOTE, dataGames } from "@/lib/data-product/dataset";
import { DAILY_CALLS } from "@/lib/data-product/keys";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: "TCG Prices Data API docs",
  description: "How to use the TCG Prices sealed price data API: endpoints, keys, the labelled daily history format, CSV exports and limits.",
  ...canon("/data/docs"),
};

const B = "https://tcgprices.app/api/data/v1";

function Ep({ method = "GET", path, plan, children }: { method?: string; path: string; plan: string; children: React.ReactNode }) {
  return (
    <section className="card-surface flex flex-col gap-2 p-4">
      <h3 className="font-mono text-sm font-bold">
        {method} {path} <span className="ml-2 rounded bg-raised px-2 py-0.5 font-sans text-xs font-normal">{plan}</span>
      </h3>
      <div className="text-sm">{children}</div>
    </section>
  );
}

export default function Docs() {
  const games = dataGames();
  return (
    <article className="flex max-w-3xl flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-3xl font-black">TCG Prices Data API</h1>
        <p className="text-muted">
          Base URL <code>{B}</code>. JSON unless stated. Paid endpoints need your key as <code>Authorization: Bearer &lt;key&gt;</code> (or <code>?key=</code>). Get a key on the{" "}
          <Link className="link" href="/data/pricing">pricing page</Link>.
        </p>
      </header>

      <section className="flex flex-col gap-2 text-sm">
        <h2 className="text-lg font-bold">The data</h2>
        <p>{DATA_NOTE}</p>
        <p>
          Product ids are TCGplayer product ids, so the data joins to anything that uses them. Markets: <code>US UK CA AU EU SG</code>. Money is in cents of the market&apos;s own currency in JSON, and in
          units with two decimals in CSV.
        </p>
      </section>

      <h2 className="text-lg font-bold">Endpoints</h2>
      <Ep path="/products.json" plan="Free">
        Every product the history covers: <code>id, slug, name, game, gameSlug, set, type, releasedOn, markets, url</code> and <code>latest</code> (the newest clean price per market). Updated daily.
      </Ep>
      <Ep path="/history/{id}?market=US&from=2026-12-01" plan="Analyst, Pro">
        One product&apos;s daily history: <code>{`{ meta, product, history: { US: { currency, days: [{ d, raw, clean, flag? }] } } }`}</code>. Both parameters are optional.
      </Ep>
      <Ep path="/export/{game}" plan="Analyst, Pro">
        A game&apos;s whole history as gzipped CSV, one row per product, market and day: <code>tcgplayer_product_id, game, set, product, product_type, market, currency, date, cheapest_store_price_raw, cheapest_store_price_clean, flag</code>.
        Game slugs: {games.map((g) => g.slug).join(", ")}.
      </Ep>
      <Ep path="/export/all" plan="Pro">
        Every game in one gzipped CSV.
      </Ep>
      <Ep path="/report/{id}" plan="Analyst, Pro, or the report's pass">
        A monthly report as JSON, ids like <code>pokemon-2026-12</code> (<Link className="link" href="/data/reports">list</Link>).
      </Ep>
      <Ep path="/me" plan="Analyst, Pro">
        Your plan and its daily limit: a quick way to check a key.
      </Ep>
      <p className="text-sm">
        Free, no key: <Link className="link" href="/data/sealed-prices.csv">today&apos;s prices CSV</Link> and <Link className="link" href="/data/price-index.json">the Sealed Price Index</Link> (CC BY 4.0).
      </p>

      <section className="flex flex-col gap-2 text-sm">
        <h2 className="text-lg font-bold">Example</h2>
        <pre className="overflow-x-auto rounded bg-raised p-3 text-xs">{`curl -H "Authorization: Bearer $TCGP_KEY" \\
  "${B}/history/668496?market=US&from=2026-12-01"

curl -H "Authorization: Bearer $TCGP_KEY" -o pokemon.csv.gz "${B}/export/pokemon"`}</pre>
      </section>

      <section className="flex flex-col gap-2 text-sm">
        <h2 className="text-lg font-bold">Limits and licence</h2>
        <p>
          Analyst {DAILY_CALLS.analyst.toLocaleString("en-US")} calls a day, Pro {DAILY_CALLS.pro.toLocaleString("en-US")}; the count resets at 00:00 UTC and a call over it answers 429. Errors: 401 no or bad
          key, 403 plan too low, 404 unknown id or game.
        </p>
        <p>
          Analyst: use the data inside your own work and publish charts and figures with a credit (&quot;Prices: TCG Prices&quot; linking to tcgprices.app). Pro: use it inside your own app, site or service
          for your users. Neither plan may resell or redistribute the raw files as a dataset.
        </p>
      </section>
    </article>
  );
}
