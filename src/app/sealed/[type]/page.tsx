import { RegionLine } from "@/components/RegionLine";
import { TitleAds } from "@/components/TitleAds";
import { MoreRow } from "@/components/MoreRow";
import { abs } from "@/lib/site";
import { JsonLd } from "@/components/JsonLd";
import type { Metadata } from "next";
import Link from "@/components/Link";
import { notFound } from "next/navigation";
import { SITE } from "@/site.config";
import { canon } from "@/lib/site";
import { robotsFor } from "@/lib/robots-meta";
import { adSearch, cardAds } from "@/lib/card-ads";
import { type Hub, sealedHubs, sealedHubListing } from "@/lib/hubs";
import { sealedTypeTitleLadder, typeWords } from "@/lib/hub-snippet";
import { fitTitle } from "@/lib/seo-title";
import { setById } from "@/lib/data";
import { lineOfSet } from "@/lib/lines";
import { rankProducts } from "@/lib/home-demand";
import { typeLine } from "@/lib/home-line";
import { AnswerLine } from "@/components/AnswerLine";
import { FilterGrid } from "@/components/FilterGrid";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { SealedQuickBuy } from "@/components/SealedQuickBuy";
import { bigCaseItems } from "@/lib/big-ticket-items";
import { ReturnCard } from "@/components/ReturnCard";

export const dynamic = "force-dynamic"; // one CDN copy per URL (next.config.js CDN_PAGES), never ISR

const words = (h: Hub) => typeWords(h.items[0].sealedType ?? h.label, h.label, h.items.map((p) => p.name));
const hub = (slug: string) => sealedHubs().find((h) => h.slug === slug) ?? null;

/** The game that owns the type: at least 80% of its products (one misfiled product never hides it), else none. */
function owner(h: Hub): string | null {
  const lines = h.items.map((p) => lineOfSet(setById(p.setId)));
  const count = new Map<string, number>();
  for (const l of lines) if (l) count.set(l.id, (count.get(l.id) ?? 0) + 1);
  const [topId, topN] = [...count].sort((a, b) => b[1] - a[1])[0] ?? ["", 0];
  const line = topN >= 0.8 * h.items.length ? lines.find((l) => l?.id === topId) ?? null : null;
  return line ? line.seo?.name ?? line.short : null;
}

/** "TCG Booster Pack Prices: 965 Compared", or the game's own name where one game owns the type ("Lorcana Illumineer's Trove Prices"). This page
 *  owns its kind's search (owner, 2027-01-01); the home page names them all and /sealed lists them. */
export function generateMetadata({ params }: { params: { type: string } }): Metadata {
  const h = hub(params.type);
  if (!h) return {};
  const game = owner(h);
  const w = words(h);
  return {
    title: fitTitle(sealedTypeTitleLadder(game ?? SITE.gameShort, w.type, h.items.length)),
    description: `Compare prices for ${h.items.length.toLocaleString("en-US")} ${game ? `${game} ${w.label}` : `${SITE.gameShort} ${w.label.toLowerCase()} from every card game`} across ${SITE.stores.length.toLocaleString("en-US")} stores, TCGplayer and eBay, in your currency. Updated twice a day.`,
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
  const types = sealedHubs();
  return (
    <div className="list-page">
      <div className="list-head">
        <Breadcrumbs items={[{ name: "Sealed", href: "/sealed" }, { name: h.label }]} />
        <h1 className="page-h1">{SITE.gameShort} {words(h).label.toLowerCase()}{h.slug === "case" && " and other sealed cases"}</h1>
        <AnswerLine lines={typeLine(items)} className="mt-3 max-w-3xl text-muted" />
        <p className="mt-2 text-sm text-muted">{h.items.length.toLocaleString()} products, most popular first. Filter by stock or sort by price. <Link className="link" href="/methodology">How it works</Link></p>
        <RegionLine />
        <TitleAds />
      </div>
      {types.length > 1 && (
        <nav aria-label="Product types" className="type-tabs">
          {/* One row that scrolls sideways at every width: a wrapping row changes its line count when the web font arrives. */}
          <MoreRow>
            <ul className="scroller type-row">
              <li>
                <Link href="/sealed" className="type-pill">All sealed</Link>
              </li>
              {types.map((x) => (
                <li key={x.slug}>
                  {x.slug === h.slug ? <span aria-current="page" className="type-pill">{x.label}</span> : <Link href={`/sealed/${x.slug}`} className="type-pill">{x.label}</Link>}
                </li>
              ))}
            </ul>
          </MoreRow>
        </nav>
      )}
      {items.length > 0 && (
        <JsonLd data={{ "@context": "https://schema.org", "@type": "ItemList", name: `${SITE.gameShort} ${h.label.toLowerCase()}`, numberOfItems: items.length, itemListElement: rankProducts(items).slice(0, 30).map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.name, url: abs(`/card/${p.slug}`) })) }} />
      )}
      <ReturnCard />
      {/* Big ticket cases with their buy buttons before the list (owner, 2026-12-31). */}
      {h.slug === "case" && <SealedQuickBuy title="Popular cases to buy today" from="big_cases" items={bigCaseItems(8)} />}
      <FilterGrid items={items} games noun={h.label.toLowerCase()} />
    </div>
  );
}
