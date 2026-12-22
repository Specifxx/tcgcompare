import type { Metadata } from "next";
import { robotsFor } from "@/lib/robots-meta";
import { shippedOffers } from "@/lib/store-shipping";
import { notFound, permanentRedirect } from "next/navigation";
import Link from "@/components/Link";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { GoodPriceChecker } from "@/components/GoodPriceChecker";
import { PriceTable } from "@/components/PriceTable";
import { JsonLd } from "@/components/JsonLd";
import { SITE } from "@/site.config";
import { meta, priceOf, productBySlug, refCents, setById } from "@/lib/data";
import { culledEntry } from "@/lib/culled";
import { isPreorder } from "@/lib/preorders";
import { productOffers, ebayQueryFor } from "@/lib/product-page";
import { ebayQueryOf } from "@/lib/lines";
import { shortName } from "@/lib/names";
import { imageAt } from "@/lib/image";
import { money } from "@/lib/format";
import { sourceNameServer } from "@/lib/sources";
import { storeCheckedMap } from "@/lib/store-checked";
import { fitTitle } from "@/lib/seo-title";
import { CURRENCY, MARKETS, MARKET_LABEL, type Market } from "@/lib/site-types";
import { GOOD_PRICE_PATH, goodPricePath, marketFacts, priceBands, type MarketFacts } from "@/lib/good-price";
import { goodPriceIndexable } from "@/lib/good-price-list";

// One page per product (lib/good-price.ts): type a price, get the verdict. The figures and the price bands are in the server HTML
// (citable as they stand); the checker is a client island over the same offers. One CDN copy a day (next.config.js CDN_PAGES).
// Indexable only for the top 200 (lib/good-price-list.ts) whose product page is indexable; any other sealed product still has a
// page (noindex, follow), so a URL that leaves the top 200 never 404s.
export const dynamic = "force-dynamic";

const the = (mk: Market) => (mk === "US" || mk === "UK" ? `the ${MARKET_LABEL[mk]}` : MARKET_LABEL[mk]);
const day = (iso: string | undefined) => (iso ? new Date(iso).toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : null);

function load(slug: string) {
  const p = productBySlug(slug);
  if (!p || p.kind !== "sealed") return null;
  const set = setById(p.setId);
  const offers = productOffers(priceOf(p.id).offers, !!set && isPreorder(set));
  const facts = MARKETS.map((mk) => marketFacts(offers, mk, CURRENCY[mk]));
  // The market the page's words lead with: the US when a store has it in stock there, else the market with the most stores in stock.
  const lead = facts.find((f) => f.market === "US" && f.inStockStores > 0) ?? [...facts].sort((a, b) => b.inStockStores - a.inStockStores)[0];
  return { p, set, offers, facts, lead, name: shortName(p.name) };
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const d = load(params.slug);
  if (!d) return {};
  const { p, lead, name } = d;
  const title = fitTitle([`Is it a good price? ${name} price check`, `${name}: is it a good price?`, `${name} price check`]).absolute;
  const description =
    lead.cheapestCents != null
      ? `A good price for ${name} in ${the(lead.market)} today is ${money(lead.cheapestCents, lead.currency)} or less, the cheapest of ${lead.inStockStores} ${lead.inStockStores === 1 ? "store" : "stores"} with it in stock. Type any price to check it.`
      : `Type a price for ${name} and see how it compares with every store ${SITE.name} reads. No store has it in stock right now.`;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: goodPricePath(p.slug) },
    ...robotsFor(goodPriceIndexable(p.slug) ? "everyone" : "not-google"),
    openGraph: { type: "website", siteName: SITE.name, url: goodPricePath(p.slug), title, description, ...(p.image ? { images: [imageAt(p.image, "in_1000x1000")!] } : {}) },
  };
}

function BandLine({ f }: { f: MarketFacts }) {
  const b = priceBands(f);
  if (!b) return null;
  const m = (c: number) => money(c, f.currency);
  return (
    <ul className="mt-2 space-y-1 text-sm">
      <li>
        <b className="text-up">Good price:</b> {m(f.cheapestCents!)} or less (the cheapest in-stock store{f.cheapestSource ? `, ${sourceNameServer({ source: f.cheapestSource, market: f.market })}` : ""})
      </li>
      {b.fairUnder != null && (
        <li>
          <b>Fair:</b> under {m(b.fairUnder)} (under what most stores ask)
        </li>
      )}
      {b.typical != null && (
        <li>
          <b>Typical:</b> about {m(b.typical)} (the median of {f.inStockStores} stores)
        </li>
      )}
      <li>
        <b className="text-down">You can pay less:</b> over {m(b.highOver)}
      </li>
    </ul>
  );
}

export default function GoodPricePage({ params }: { params: { slug: string } }) {
  const d = load(params.slug);
  if (!d) {
    // A product the sealed focus dropped, or a slug that is not a sealed product: the checker's front page, never a 404 for a URL we listed.
    if (culledEntry(params.slug)) permanentRedirect(GOOD_PRICE_PATH);
    notFound();
  }
  const { p, set, offers, facts, lead, name } = d;
  const m = meta();
  const checked = storeCheckedMap(m, SITE.stores, offers.map((o) => o.source));
  const leadDay = lead.cheapestSource ? day(checked[lead.cheapestSource] ?? m?.updatedAt) : day(m?.updatedAt);
  const ref = refCents(p.id);
  const stocked = facts.filter((f) => f.inStockStores > 0);
  const ebayQuery = ebayQueryFor(name, ebayQueryOf(set));
  const leadMoney = (c: number) => money(c, lead.currency);
  const faq = [
    {
      q: `What is a good price for ${name}?`,
      a:
        lead.cheapestCents != null
          ? `In ${the(lead.market)}, ${leadMoney(lead.cheapestCents)} or less${leadDay ? ` (checked ${leadDay})` : ""}: that is the cheapest of the ${lead.inStockStores} ${lead.inStockStores === 1 ? "store" : "stores"} we read with it in stock${lead.medianCents != null ? `, and most stores ask about ${leadMoney(lead.medianCents)}` : ""}. Prices are item prices before shipping.`
          : `No store we read has it in stock right now, so there is no store price to compare with.${ref != null ? ` TCGplayer's market price is US${money(ref)}.` : ""}`,
    },
    { q: "How does the checker decide?", a: "Within 1% of the cheapest in-stock store price is a good price; under the median (the middle store price) is fair; about the median is typical; above it, you can pay less elsewhere. eBay and TCGplayer are shown, labelled Ad, but never counted as the cheapest store." },
    { q: "Do you keep the price I type?", a: "No. The check runs in your browser against today's prices on this page. Nothing you type is sent or stored." },
  ];

  return (
    <div className="max-w-4xl">
      <Breadcrumbs items={[{ name: "Tools", href: "/tools" }, { name: "Is this a good price?", href: GOOD_PRICE_PATH }, { name }]} />
      <div className="mt-3 flex items-start gap-4">
        {p.image && <img src={imageAt(p.image, "200w")!} alt={name} width={96} height={96} className="h-24 w-24 shrink-0 rounded-lg bg-white object-contain p-1" loading="eager" />}
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-black sm:text-3xl">Is this a good price for {name}?</h1>
          {set && <p className="mt-1 text-sm text-muted">{set.name}</p>}
        </div>
      </div>
      {lead.cheapestCents != null ? (
        <p className="mt-4 leading-7" data-answer="">
          A good price for {name} in {the(lead.market)} today is <strong className="tabular-nums">{leadMoney(lead.cheapestCents)}</strong> or less
          {leadDay ? ` (checked ${leadDay})` : ""}: the cheapest of the {lead.inStockStores} {lead.inStockStores === 1 ? "store" : "stores"} we read with it in stock
          {lead.cheapestSource ? `, at ${sourceNameServer({ source: lead.cheapestSource, market: lead.market })}` : ""}.
          {lead.medianCents != null && <> Most stores ask about {leadMoney(lead.medianCents)}.</>}
          {ref != null && <> TCGplayer’s market price is US{money(ref)}.</>} Type the price you were quoted below.
        </p>
      ) : (
        <p className="mt-4 leading-7">No store we read has {name} in stock right now. You can still type a price; the full price list below shows every listing we found.</p>
      )}

      <div className="mt-5">
        <GoodPriceChecker offers={offers} productId={p.id} name={name} />
      </div>

      {stocked.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-2xl font-black">Good price, by country</h2>
          <p className="mt-1 text-sm text-muted">Store prices in each country’s own currency, before shipping, never converted.</p>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            {stocked.map((f) => (
              <div key={f.market} className="rounded-xl border border-line p-4">
                <p className="font-semibold">
                  {MARKET_LABEL[f.market]} <span className="text-xs font-normal text-muted">{f.inStockStores} of {f.listedStores} {f.listedStores === 1 ? "store" : "stores"} in stock</span>
                </p>
                <BandLine f={f} />
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="mt-10">
        <h2 className="font-display text-2xl font-black">Every store’s price</h2>
        <div className="mt-3">
          <PriceTable ebayQuery={ebayQuery} tcgUrl={p.tcgUrl || undefined} {...shippedOffers(offers)} fx={m?.fx ?? { USD: 1 }} productId={p.id} page="goodprice" image={p.image ? imageAt(p.image, "200w") : null} product={name} checked={checked} tableId={null} />
        </div>
        <p className="mt-2 text-xs text-muted">
          Every store we track is listed, whether it pays us or not. <Link className="link" href={`/card/${p.slug}`}>{name}: full price page and history</Link>
        </p>
      </section>

      <section className="mt-10">
        <h2 className="font-display text-2xl font-black">Questions</h2>
        <dl className="mt-3 space-y-4">
          {faq.map((f) => (
            <div key={f.q}>
              <dt className="font-semibold">{f.q}</dt>
              <dd className="mt-1 text-muted">{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>
      <p className="mt-8 text-sm text-muted">
        Checking another product? <Link href={GOOD_PRICE_PATH} className="link">Pick one, or paste any store’s link</Link>.
      </p>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }} />
    </div>
  );
}
