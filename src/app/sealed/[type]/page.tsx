import { abs } from "@/lib/site";
import { JsonLd } from "@/components/JsonLd";
import type { Metadata } from "next";
import Link from "@/components/Link";
import { notFound } from "next/navigation";
import { SITE } from "@/site.config";
import { canon } from "@/lib/site";
import { robotsFor } from "@/lib/robots-meta";
import { InlineAds } from "@/components/InlineAds";
import { adSearch, cardAds } from "@/lib/card-ads";
import { sealedHubs, sealedHubListing } from "@/lib/hubs";
import { setById } from "@/lib/data";
import { lineOfSet } from "@/lib/lines";
import { rankProducts } from "@/lib/home-demand";
import { typeLine } from "@/lib/home-line";
import { AnswerLine } from "@/components/AnswerLine";
import { PageFan } from "@/components/list/PageFan";
import { TypeArt } from "@/components/list/TypeArt";
import { FilterGrid } from "@/components/FilterGrid";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ReturnCard } from "@/components/ReturnCard";

export const dynamic = "force-dynamic"; // one CDN copy per URL (next.config.js CDN_PAGES), never ISR

const hub = (slug: string) => sealedHubs().find((h) => h.slug === slug) ?? null;

/** "Lorcana Illumineer's Troves: Prices by Set" when every product is one game's, else "TCG Structure Decks: Prices by Set".
 *  It read "TCG illumineer's troves by set and price": lower case, and the generic word where a game owns the type (SEO audit
 *  2026-12-21). */
function hubTitle(h: { label: string; items: { setId: number }[] }): string {
  // The game that owns the type: at least 80% of its products (one misfiled product never hides it), else none.
  const lines = h.items.map((p) => lineOfSet(setById(p.setId)));
  const count = new Map<string, number>();
  for (const l of lines) if (l) count.set(l.id, (count.get(l.id) ?? 0) + 1);
  const [topId, topN] = [...count].sort((a, b) => b[1] - a[1])[0] ?? ["", 0];
  const line = topN >= 0.8 * h.items.length ? lines.find((l) => l?.id === topId) ?? null : null;
  const game = line ? line.seo?.name ?? line.short : SITE.gameShort;
  const label = h.label.replace(/(^|\s)(\p{L})/gu, (_m, sp: string, c: string) => sp + c.toUpperCase());
  return `${game} ${label}: Prices by Set`;
}

export function generateMetadata({ params }: { params: { type: string } }): Metadata {
  const h = hub(params.type);
  if (!h) return {};
  return {
    title: hubTitle(h),
    description: `Compare prices for ${h.items.length} ${SITE.game} ${h.label.toLowerCase()}. Search by name, filter by stock or budget and sort by price to find a store.`,
    ...canon(`/sealed/${h.slug}`),
    ...robotsFor(sealedHubListing(h.slug)),
  };
}

// The minimal look (2026-11-13): the headline, today's prices (2026-12-22, lib/home-line.ts), one line, the other product types as a row
// of chips (the page's filters; they were a section under the grid), then every product of the type.
export default function SealedHub({ params }: { params: { type: string } }) {
  const h = hub(params.type);
  if (!h) notFound();
  const items = h.items;
  const others = sealedHubs().filter((x) => x.slug !== h.slug);
  return (
    <div className="flex flex-col gap-6">
      <header className="page-fan-host list-head">
        <PageFan srcs={rankProducts(items).slice(0, 12).map((p) => p.image)} />
        <Breadcrumbs items={[{ name: "Sealed", href: "/sealed" }, { name: h.label }]} />
        <h1 className="font-display text-3xl font-bold tracking-tight sm:text-5xl">{SITE.gameShort} {h.label.toLowerCase()}</h1>
        <AnswerLine lines={typeLine(items)} className="mt-3 max-w-3xl text-muted" />
        <p className="mt-2 text-sm text-muted">{h.items.length.toLocaleString()} products, most popular first. Filter by stock or sort by price. <Link className="link" href="/methodology">How it works</Link></p>
      </header>
      {others.length > 0 && (
        <nav aria-label="Other product types">
          {/* One row that scrolls sideways at every width: a wrapping row changes its line count when the web font arrives. */}
          <ul className="scroller type-row">
            <li>
              <Link href="/sealed" className="type-pill"><TypeArt />All sealed</Link>
            </li>
            {others.map((x) => (
              <li key={x.slug}>
                <Link href={`/sealed/${x.slug}`} className="type-pill"><TypeArt type={x.slug} />{x.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
      {items.length > 0 && (
        <JsonLd data={{ "@context": "https://schema.org", "@type": "ItemList", name: `${SITE.gameShort} ${h.label.toLowerCase()}`, numberOfItems: items.length, itemListElement: rankProducts(items).slice(0, 30).map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.name, url: abs(`/card/${p.slug}`) })) }} />
      )}
      <ReturnCard />
      <FilterGrid items={items} games noun={h.label.toLowerCase()} />
      <InlineAds ads={cardAds({ kind: "sealed", limit: 10 })} search={adSearch()} page="sealed-type" />
    </div>
  );
}
