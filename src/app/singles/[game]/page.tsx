import { RegionLine } from "@/components/RegionLine";
import { TitleAds } from "@/components/TitleAds";
import { lineByCategory } from "@/lib/lines";
import { pageAds } from "@/lib/card-ads";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "@/components/Link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { SingleGrid } from "@/components/singles/SingleTile";
import { SinglesSearchForm } from "@/components/singles/SinglesSearchForm";
import { readMeta, readSets, readTop, shownGame } from "@/lib/singles/store";
import { tileOf } from "@/lib/singles/model";
import { gamePath, setPath } from "@/lib/singles/format";
import { canon } from "@/lib/site";
import { dayOf, singlesGameAnswer } from "@/lib/answer-lines";
import { AnswerLine } from "@/components/AnswerLine";

// A game's singles hub: the week's movers, the most valuable cards, every set. Indexable once the game has a released card.
export const dynamic = "force-dynamic";

export function generateMetadata({ params }: { params: { game: string } }): Metadata {
  const g = shownGame(params.game);
  if (!g) return {};
  const m = readMeta().games[g.slug];
  return {
    title: `${g.name} Card Prices: Every Set and Single`,
    description: `${g.name} single-card prices${m ? ` for ${m.cards.toLocaleString("en-US")} cards in ${m.sets} sets` : ""}: TCGplayer market price per printing, price history and the week's biggest movers. Updated daily.`,
    ...canon(gamePath(g.slug)),
    robots: g.index === false || !m?.indexed ? { index: false, follow: true } : undefined,
  };
}

export default function SinglesGame({ params }: { params: { game: string } }) {
  const g = shownGame(params.game);
  if (!g) notFound();
  const { sets, generatedAt } = readSets(g.slug);
  const names = new Map(sets.map((s) => [s.slug, s.name]));
  const top = readTop(g.slug);
  const best = top.top[0];
  const counts = readMeta().games[g.slug];
  const move = (c: (typeof top.up)[number]) => ({ ...tileOf(g.slug, c.set, names.get(c.set) ?? c.set, c), change: c.was ? ((c.v - c.was) / c.was) * 100 : undefined });
  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-3">
        <Breadcrumbs items={[{ name: "Singles", href: "/singles" }, { name: g.name }]} />
        <h1 className="page-h1">{g.name} card prices</h1>
        <AnswerLine
          lines={{ US: singlesGameAnswer({ game: g.name, top: best ? { name: best.n, set: names.get(best.set) ?? best.set, cents: best.v } : null, cards: counts?.cards ?? 0, sets: counts?.sets ?? sets.length, day: dayOf(generatedAt) }) }}
          className="max-w-3xl"
        />
        <RegionLine />
        <TitleAds {...pageAds({ line: lineByCategory(g.category)?.id })} />
        <SinglesSearchForm game={g.slug} />
      </div>
      {top.up.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-bold">Biggest rises this week</h2>
          <SingleGrid items={top.up.slice(0, 10).map(move)} eager={5} />
        </section>
      )}
      {top.down.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-bold">Biggest falls this week</h2>
          <SingleGrid items={top.down.slice(0, 10).map(move)} />
        </section>
      )}
      {top.top.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-bold">Most valuable {g.name} cards</h2>
          <SingleGrid items={top.top.slice(0, 20).map((c) => tileOf(g.slug, c.set, names.get(c.set) ?? c.set, c))} />
        </section>
      )}
      <section aria-labelledby="sets-h">
        <h2 id="sets-h" className="mb-3 text-lg font-bold">
          All {sets.length} sets
        </h2>
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {sets.map((s) => (
            <li key={s.slug}>
              <Link href={setPath(g.slug, s.slug)} className="card-surface flex items-baseline justify-between gap-3 px-4 py-3 hover:bg-raised">
                <span className="min-w-0 truncate font-medium text-ink">{s.name}</span>
                <span className="shrink-0 text-xs text-muted">
                  {s.cards} cards{s.released ? ` · ${s.released.slice(0, 4)}` : ""}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
