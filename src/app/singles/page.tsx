import { RegionLine } from "@/components/RegionLine";
import { TitleAds } from "@/components/TitleAds";
import type { Metadata } from "next";
import Link from "@/components/Link";
import { SingleGrid } from "@/components/singles/SingleTile";
import { SinglesSearchForm } from "@/components/singles/SinglesSearchForm";
import { readMeta, readStoreNames, readTop, shownGames } from "@/lib/singles/store";
import { tileOf } from "@/lib/singles/model";
import { gameChip, gamePath, shortDate } from "@/lib/singles/format";
import { readSets } from "@/lib/singles/store";
import { canon } from "@/lib/site";
import { dayOf, singlesHomeAnswer } from "@/lib/answer-lines";
import { AnswerLine } from "@/components/AnswerLine";

// Single cards on TCG Prices (owner, 2026-12-07: singles "all in tcgprices.app using its own design"): every game's cards priced
// by TCGplayer's market price, in the site's own tiles and quick view. Data: lib/singles/store.ts.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Single Card Prices for Every Trading Card Game",
  description: "What is a single card worth? TCGplayer market prices per printing, price history and the week's biggest movers for every trading card game, updated daily.",
  ...canon("/singles"),
};

const n = (x: number) => x.toLocaleString("en-US");

export default function SinglesHome() {
  const meta = readMeta();
  const games = shownGames();
  const cards = games.reduce((t, g) => t + (meta.games[g.slug]?.cards ?? 0), 0);
  const stores = Object.keys(readStoreNames()).length;
  const lead = games[0];
  const setName = (game: string) => {
    const m = new Map(readSets(game).sets.map((s) => [s.slug, s.name]));
    return (slug: string) => m.get(slug) ?? slug;
  };
  const leadTop = lead ? readTop(lead.slug) : null;
  const leadName = lead ? setName(lead.slug) : null;
  // The first three games whose dearest cards we list (Magic's and One Piece's are their own sites' to show).
  const tops: Parameters<typeof singlesHomeAnswer>[0][number][] = [];
  for (const g of games) {
    const c = readTop(g.slug).top[0];
    if (c) tops.push({ game: gameChip(g.name), name: c.n, set: setName(g.slug)(c.set), cents: c.v });
    if (tops.length === 3) break;
  }
  const byCards = [...games].sort((a, b) => (meta.games[b.slug]?.cards ?? 0) - (meta.games[a.slug]?.cards ?? 0));
  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-4">
        <p className="eyebrow">Single cards</p>
        <h1 className="page-h1">Single card prices for every game</h1>
        <AnswerLine lines={{ US: singlesHomeAnswer(tops, dayOf(meta.generatedAt)) }} className="max-w-3xl" />
        <p className="max-w-2xl text-muted">
          {n(cards)} cards across {games.length} games, each with TCGplayer&apos;s market price per printing (what copies recently sold for, in US$), its price history
          {stores ? ` and the ${n(stores)} US stores we check for it in stock` : ""}.{meta.generatedAt && !tops.length ? ` Updated ${shortDate(meta.generatedAt)}.` : ""}
        </p>
        <RegionLine />
        <TitleAds />
        <SinglesSearchForm big />
      </div>

      {lead && leadTop && leadName && leadTop.up.length > 0 && (
        <section>
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <h2 className="text-lg font-bold">{lead.name}: biggest rises this week</h2>
            <Link className="link text-sm" href={gamePath(lead.slug)}>
              Every {lead.name} card
            </Link>
          </div>
          <SingleGrid items={leadTop.up.slice(0, 10).map((c) => ({ ...tileOf(lead.slug, c.set, leadName(c.set), c), change: c.was ? ((c.v - c.was) / c.was) * 100 : undefined }))} eager={5} />
        </section>
      )}
      {lead && leadTop && leadName && leadTop.top.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-bold">Most valuable {lead.name} cards</h2>
          <SingleGrid items={leadTop.top.slice(0, 10).map((c) => tileOf(lead.slug, c.set, leadName(c.set), c))} />
        </section>
      )}

      <section aria-labelledby="games-h">
        <h2 id="games-h" className="mb-3 text-lg font-bold">
          Every game
        </h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {byCards.map((g) => (
            <li key={g.slug}>
              <Link href={gamePath(g.slug)} className="card-surface flex h-full flex-col gap-1 p-4 hover:bg-raised">
                <b className="text-ink">{g.name}</b>
                <span className="text-xs text-muted">
                  {n(meta.games[g.slug]?.cards ?? 0)} cards · {n(meta.games[g.slug]?.sets ?? 0)} sets
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <p className="text-xs text-muted">
        Prices are TCGplayer market prices in US dollars, updated once a day. Store prices are each store&apos;s own Near Mint price as last read. We may earn a commission when you buy through eBay or TCGplayer; it never changes a price shown here.
      </p>
    </div>
  );
}
