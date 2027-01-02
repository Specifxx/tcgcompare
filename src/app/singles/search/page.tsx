import { RegionLine } from "@/components/RegionLine";
import { TitleAds } from "@/components/TitleAds";
import type { Metadata } from "next";
import Link from "@/components/Link";
import { SingleGrid } from "@/components/singles/SingleTile";
import { SinglesSearchForm } from "@/components/singles/SinglesSearchForm";
import { readSets, shownGames } from "@/lib/singles/store";
import { searchSingles, tileOf } from "@/lib/singles/model";

// Single-card search: a card name, a set code or a collector number, across every game or one (?game=). Results are TCG Prices
// tiles that open the quick view. A results page is noindex; the CDN keeps each query's page (next.config.js).
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Search single cards", robots: { index: false, follow: true }, alternates: { canonical: "/singles/search" } };

export default function SinglesSearch({ searchParams }: { searchParams: { q?: string; game?: string } }) {
  const q = (searchParams.q ?? "").slice(0, 80);
  const games = shownGames();
  const game = games.find((g) => g.slug === searchParams.game) ?? null;
  const { hits, total } = q.trim().length >= 2 ? searchSingles(q, game?.slug ?? null, 60) : { hits: [], total: 0 };
  const names = new Map<string, Map<string, string>>();
  const setName = (g: string, s: string) => {
    if (!names.has(g)) names.set(g, new Map(readSets(g).sets.map((x) => [x.slug, x.name])));
    return names.get(g)!.get(s) ?? s;
  };
  return (
    <div className="flex flex-col gap-6">
      <h1 className="page-h1">{q ? `Cards matching “${q}”` : "Search single cards"}</h1>
      <RegionLine />
      <TitleAds />
      <SinglesSearchForm q={q} game={game?.slug} big />
      {game && (
        <p className="text-sm text-muted">
          In {game.name} only. <Link className="link" href={`/singles/search?q=${encodeURIComponent(q)}`}>Search every game</Link>
        </p>
      )}
      <p className="text-sm text-muted" aria-live="polite">
        {q
          ? total
            ? `${total.toLocaleString("en-US")} cards found${total > hits.length ? `, showing the first ${hits.length}` : ""}.`
            : "No card matches that. Try the card's name alone, or its set code and number."
          : "Type a card name, a set code or a collector number."}
      </p>
      {hits.length > 0 && <SingleGrid items={hits.map((h) => tileOf(h.game, h.set, setName(h.game, h.set), h))} eager={5} />}
    </div>
  );
}
