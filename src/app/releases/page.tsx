import type { Metadata } from "next";
import Link from "@/components/Link";
import { JsonLd } from "@/components/JsonLd";
import { RegionLine } from "@/components/RegionLine";
import { TitleAds } from "@/components/TitleAds";
import { FromShops } from "@/components/market/MarketBoards";
import { imageAt } from "@/lib/image";
import { RECENT_DAYS, releases, type Release } from "@/lib/market-data";
import { daysUntil, longDate, todayIso } from "@/lib/preorders";
import { inOrder, relativeDay, timelineMonths } from "@/lib/release-timeline";
import { fitTitle } from "@/lib/seo-title";
import { abs, canon } from "@/lib/site";
import { SITE } from "@/site.config";

// /releases (owner, 2027-01-02: "the product releases, like a timeline that's really really cool"): what comes out and when, month by
// month, with today's shop price. Dates are TCGplayer's published ones; a set with none says so, never a guess.
export const revalidate = 21600;
const H2 = "sec-h2 mb-3";

export function generateMetadata(): Metadata {
  const next = inOrder(releases().coming)[0];
  const year = (next?.date ?? todayIso()).slice(0, 4);
  return {
    title: fitTitle([`${SITE.gameShort} Release Calendar ${year}: Every Upcoming Set`, `${SITE.gameShort} Release Calendar ${year}`]),
    description: `${SITE.gameShort} releases month by month${next ? `: ${next.name} is next, on ${longDate(next.date)}` : ""}. Every dated set with its products and today's shop price.`,
    ...canon("/releases"),
  };
}

export default function Releases() {
  const today = todayIso();
  const { coming, undated, recent } = releases(today);
  const soon = inOrder(coming);
  const months = timelineMonths(soon);
  const out = inOrder(recent, true);
  const next = soon[0];
  const days = next ? daysUntil(next.date, today) : null;
  return (
    <div className="flex flex-col gap-10">
      {soon.length > 0 && <JsonLd data={{ "@context": "https://schema.org", "@type": "ItemList", name: `Upcoming ${SITE.gameShort} releases`, numberOfItems: soon.length, itemListElement: soon.map((r, i) => ({ "@type": "ListItem", position: i + 1, name: r.name, url: abs(r.href) })) }} />}
      <div>
        <p className="text-xs uppercase tracking-wide text-brand-400">Release calendar · updated daily</p>
        <h1 className="page-h1">{SITE.gameShort} release calendar</h1>
        <p data-answer="" className="mt-3 max-w-3xl text-muted">
          {next ? <>The next {SITE.game} release is {next.game ? `${next.game.short}: ` : ""}{next.name}, out on {longDate(next.date)}.{soon.length > 1 ? ` ${soon.length} releases have a date so far.` : ""}</> : <>No new {SITE.game} set has a published date today. The latest releases are below.</>}
        </p>
        <RegionLine />
        <TitleAds />
      </div>

      {next && (
        <section aria-label="Next release" className="card-surface flex flex-wrap items-center gap-4 p-4 sm:gap-6 sm:p-6">
          {next.image ? <img src={imageAt(next.image, "400w")!} alt={next.name} width={128} height={128} className="h-24 w-24 shrink-0 rounded-xl bg-white object-contain p-2 sm:h-32 sm:w-32" /> : null}
          <div className="min-w-0 flex-1 basis-56">
            <p className="text-sm text-muted">{next.game ? `${next.game.short} · ` : ""}Next release</p>
            <p className="font-display text-xl font-bold sm:text-2xl"><Link href={next.href} className="hover:underline">{next.name}</Link></p>
            <p className="text-sm text-muted">{longDate(next.date)}</p>
            {next.lead && <FromShops name={next.lead} prices={next.prices} />}
          </div>
          {days != null && <p className="shrink-0 text-center"><span className="tabular block font-display text-4xl font-black leading-none">{days}</span><span className="text-sm text-muted">day{days === 1 ? "" : "s"} to go</span></p>}
        </section>
      )}

      {months.length > 0 && (
        <section>
          <h2 className={H2}>Coming soon</h2>
          {months.length > 1 && (
            <nav aria-label="Jump to a month" className="mb-6 flex flex-wrap gap-2 text-sm">
              {months.map((m) => <a key={m.id} href={`#${m.id}`} className="chip min-h-11">{m.label} <span className="text-muted">{m.items.length}</span></a>)}
            </nav>
          )}
          <div className="flex flex-col gap-8">
            {months.map((m) => (
              <div key={m.id} id={m.id} className="scroll-mt-24">
                <h3 className="mb-3 text-lg font-bold">{m.label}</h3>
                <ol className="tl">{m.items.map((r) => <Entry key={r.key} r={r} today={today} />)}</ol>
              </div>
            ))}
          </div>
        </section>
      )}
      {undated.length > 0 && <p className="text-sm text-muted">Announced with no date yet: {undated.join(", ")}.</p>}

      {out.length > 0 && (
        <section>
          <h2 className={H2}>Just released</h2>
          <p className="-mt-2 mb-4 text-sm text-muted">Out in the last {RECENT_DAYS} days, newest first.</p>
          <ol className="tl">{out.slice(0, 24).map((r) => <Entry key={r.key} r={r} today={today} />)}</ol>
        </section>
      )}

      <nav aria-label="More on releases" className="flex flex-wrap gap-2 text-sm">
        {[["/preorders", "Pre-order prices"], ["/sets", "Every set in order"], ["/market", "The market this week"]].map(([href, label]) => <Link key={href} href={href} className="chip min-h-11">{label}</Link>)}
      </nav>
      <p className="max-w-3xl text-sm text-muted">Dates are the ones TCGplayer publishes for each set, and publishers move them. Prices are the shops&apos; own before shipping; a product no shop has open says so.</p>
    </div>
  );
}

function Entry({ r, today }: { r: Release; today: string }) {
  return (
    <li className="card-surface flex min-w-0 gap-4 p-4">
      {r.image ? <img src={imageAt(r.image, "200w")!} alt={r.name} width={112} height={112} loading="lazy" decoding="async" className="h-20 w-20 shrink-0 rounded-xl bg-white object-contain p-1.5 sm:h-28 sm:w-28" /> : null}
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold"><time dateTime={r.date}>{longDate(r.date)}</time> <span className="font-normal text-muted">· {relativeDay(r.date, today)}</span></p>
        <h4 className="font-display text-lg font-bold leading-snug"><Link href={r.href} className="hover:underline">{r.name}</Link></h4>
        <p className="text-xs text-muted">{r.game && <><Link href={r.game.href} className="hover:underline">{r.game.short}</Link> · </>}{r.kind}</p>
        {r.lead && <FromShops name={r.lead} prices={r.prices} />}
        {r.products.length > 1 && (
          <p className="mt-2 text-sm text-muted">
            {r.products.map((p, i) => <span key={p.href}>{i > 0 && " · "}<Link href={p.href} className="link">{p.name}</Link></span>)}
            {r.more > 0 && ` · ${r.more} more`}
          </p>
        )}
      </div>
    </li>
  );
}
