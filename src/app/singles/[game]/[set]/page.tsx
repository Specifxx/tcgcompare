import { RegionLine } from "@/components/RegionLine";
import { TitleAds } from "@/components/TitleAds";
import { lineByCategory } from "@/lib/lines";
import { pageAds } from "@/lib/card-ads";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "@/components/Link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { SingleGrid } from "@/components/singles/SingleTile";
import { cardLinkRel, cardValue, type CardRow } from "@/lib/singles/cards";
import { readSet, readSets, setBySlug, setListing, shownGame } from "@/lib/singles/store";
import { robotsFor } from "@/lib/robots-meta";
import { tileOf } from "@/lib/singles/model";
import { gamePath, setPath, shortDate, usd } from "@/lib/singles/format";
import { canon } from "@/lib/site";
import { SealedQuickBuy } from "@/components/SealedQuickBuy";
import { sealedInSet } from "@/lib/hubs";
import { summaryOf } from "@/lib/data";
import { shortName } from "@/lib/names";
import { imageAt } from "@/lib/image";
import { chaseOf, setSealedPicks } from "@/lib/singles/set-sealed";
import { dayOf, singlesSetAnswer } from "@/lib/answer-lines";
import { AnswerLine } from "@/components/AnswerLine";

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
    ...robotsFor(setListing(g, set, searchParams.page == null || searchParams.page === "1")),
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
      <div className="flex flex-col gap-3">
        <Breadcrumbs items={[{ name: "Singles", href: "/singles" }, { name: g.name, href: gamePath(g.slug) }, { name: set.name }]} />
        <h1 className="page-h1">{set.name} card prices</h1>
        <AnswerLine
          lines={{ US: singlesSetAnswer({ game: g.name, set: set.name, top: top && best(top) ? { name: top.n, cents: best(top)! } : null, over20, cards: cards.length, day: dayOf(generatedAt) }) }}
          tail={set.released ? `Released ${shortDate(set.released)}.` : undefined}
          className="max-w-3xl"
        />
        <RegionLine />
        <TitleAds {...pageAds({ line: lineByCategory(g.category)?.id, setId: set.groupId })} />
      </div>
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
            The most valuable pulls in {set.name} by TCGplayer&rsquo;s market price, each at its most valuable printing.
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
