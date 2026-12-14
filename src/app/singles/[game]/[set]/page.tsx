import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "@/components/Link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { SingleGrid } from "@/components/singles/SingleTile";
import { cardLinkRel, cardValue, type CardRow } from "@/lib/singles/cards";
import { readSet, readSets, setBySlug, setInGoogle, shownGame } from "@/lib/singles/store";
import { tileOf } from "@/lib/singles/model";
import { gamePath, setPath, shortDate, usd } from "@/lib/singles/format";
import { canon } from "@/lib/site";

// One set's cards in collector-number order, PER_PAGE a page (a set of thousands would be a multi-megabyte page), as TCG Prices
// tiles that open the quick view. Page 1 is indexable while a store has one of its released cards in stock (2026-12-14); ?page=N is noindex.
export const dynamic = "force-dynamic";
const PER_PAGE = 120;

function load(params: { game: string; set: string }) {
  const g = shownGame(params.game);
  const set = g && setBySlug(g.slug, params.set);
  return g && set ? { g, set, cards: readSet(g.slug, set.slug) } : null;
}
const best = (c: CardRow) => cardValue(c.p);

export function generateMetadata({ params, searchParams }: { params: { game: string; set: string }; searchParams: { page?: string } }): Metadata {
  const x = load(params);
  if (!x) return {};
  const { g, set, cards } = x;
  const top = [...cards].sort((a, b) => (best(b) ?? 0) - (best(a) ?? 0))[0];
  return {
    title: `${set.name} Card Prices (${g.name})`.slice(0, 60 - " | TCG Prices".length),
    description: `Prices for all ${cards.length} cards in ${g.name} ${set.name}${top && best(top) ? `, from ${top.n} at ${usd(best(top)!)}` : ""}. TCGplayer market prices, updated daily.`.slice(0, 160),
    ...canon(setPath(g.slug, set.slug)),
    robots: !setInGoogle(g.slug, set) || g.index === false || (searchParams.page != null && searchParams.page !== "1") ? { index: false, follow: true } : undefined,
  };
}

export default function SinglesSet({ params, searchParams }: { params: { game: string; set: string }; searchParams: { page?: string } }) {
  const x = load(params);
  if (!x) notFound();
  const { g, set, cards } = x;
  const { generatedAt } = readSets(g.slug);
  const pages = Math.max(1, Math.ceil(cards.length / PER_PAGE));
  const page = Math.min(pages, Math.max(1, Math.floor(Number(searchParams.page ?? "1")) || 1));
  const shown = cards.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const dearest = [...cards].filter((c) => (best(c) ?? 0) > 0).sort((a, b) => (best(b) ?? 0) - (best(a) ?? 0)).slice(0, 5);
  const tile = (c: CardRow) => tileOf(g.slug, set.slug, set.name, c, cardLinkRel(c));
  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-col gap-3">
        <Breadcrumbs items={[{ name: "Singles", href: "/singles" }, { name: g.name, href: gamePath(g.slug) }, { name: set.name }]} />
        <h1 className="font-display text-3xl font-black">{set.name} card prices</h1>
        <p className="max-w-2xl text-muted">
          All {cards.length} {g.name} cards in {set.name}
          {set.released ? `, released ${shortDate(set.released)}` : ""}, with TCGplayer&rsquo;s market price for the most valuable printing of each.
          {generatedAt ? ` Updated ${shortDate(generatedAt)}.` : ""}
        </p>
      </header>
      {page === 1 && dearest.length >= 3 && (
        <section>
          <h2 className="mb-3 text-lg font-bold">The most valuable {set.name} cards</h2>
          <SingleGrid items={dearest.map(tile)} eager={5} />
        </section>
      )}
      <section>
        <h2 className="mb-3 text-lg font-bold">
          Every card{pages > 1 ? ` (page ${page} of ${pages})` : ""}
        </h2>
        <SingleGrid items={shown.map(tile)} />
      </section>
      {pages > 1 && (
        <nav className="flex flex-wrap gap-2" aria-label="Pages">
          {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
            <Link
              key={n}
              href={n === 1 ? setPath(g.slug, set.slug) : `${setPath(g.slug, set.slug)}?page=${n}`}
              rel={n === 1 ? undefined : "nofollow"}
              aria-current={n === page ? "page" : undefined}
              className={`chip min-h-10 min-w-10 justify-center ${n === page ? "border-ink bg-ink text-surface" : ""}`}
            >
              {n}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}
