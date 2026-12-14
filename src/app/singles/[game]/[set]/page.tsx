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
import { SealedQuickBuy } from "@/components/SealedQuickBuy";
import { sealedInSet } from "@/lib/hubs";
import { summaryOf } from "@/lib/data";
import { shortName } from "@/lib/names";
import { imageAt } from "@/lib/image";
import { chaseOf, setSealedPicks } from "@/lib/singles/set-sealed";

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
  // The set's header (owner's yes 2026-12-14): its box, ETB and bundle at their cheapest (a short list, so the buy is on a phone's
  // first screens), then its eight dearest cards, the chase.
  const chase = chaseOf(cards, best, 8);
  const top = chase[0];
  const over20 = cards.filter((c) => (best(c) ?? 0) >= 2000).length;
  const sealed = page === 1 ? setSealedPicks(sealedInSet(set.groupId), (id) => ({ best: summaryOf(id).best, sellers: summaryOf(id).inStockSources })) : [];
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
      {sealed.length > 0 && (
        <SealedQuickBuy
          title={`Cheapest ${set.name} booster box, ETB and bundle`}
          from="singles_set_sealed"
          items={sealed.map((p) => ({ id: p.id, slug: p.slug, name: shortName(p.name), image: imageAt(p.image, "200w"), best: summaryOf(p.id).best, stores: summaryOf(p.id).listedSources }))}
        />
      )}
      {page === 1 && chase.length >= 3 && (
        <section data-chase>
          <h2 className="mb-1 text-lg font-bold">{set.name} chase cards</h2>
          <p className="mb-3 max-w-2xl text-sm text-muted">
            The most valuable pulls in {set.name} by TCGplayer&rsquo;s market price
            {top && best(top) ? <>: {top.n} leads at {usd(best(top)!)}</> : null}
            {over20 > 1 ? <>, and {over20} cards are worth $20 or more</> : null}.
          </p>
          <SingleGrid items={chase.map(tile)} eager={8} />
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
