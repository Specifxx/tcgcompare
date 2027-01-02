import { RegionLine } from "@/components/RegionLine";
import { TitleAds } from "@/components/TitleAds";
import type { ReactNode } from "react";
import type { Metadata } from "next";
import Link from "@/components/Link";
import { SITE } from "@/site.config";
import { hotInputs, setById, summaryOf } from "@/lib/data";
import { imageAt } from "@/lib/image";
import { money, pct } from "@/lib/format";
import { shortName } from "@/lib/names";
import { dayLabel, hotChart, hotDrops, hotName, latestDay, moveLabel, HOT_FIRST, type HotRow } from "@/lib/hot100";
import { lineOfSet } from "@/lib/lines";
import { ShareButton } from "@/components/ShareButton";
import { SealedQuickBuy } from "@/components/SealedQuickBuy";
import { HotBuy } from "@/components/HotBuy";
import { KeepUpStrip } from "@/components/KeepUpStrip";
import { AnswerParts } from "@/components/AnswerLine";
import { hotLine } from "@/lib/home-line";
import type { Product } from "@/lib/site-types";

// The weekly Hot 100 (owner, 2026-11-18): RiftCompare's chart idea for this site, one stable URL that is
// posted to Reddit once a week as a plain link and title. Every number comes from the committed daily price
// history (lib/hot100.ts); nothing is fetched. Data changes only with a release, so a day's cache is exact.
// A visitor from a shared link is on a phone and came for the chart: it starts on the first screen (2026-12-22).
export const revalidate = 86400;

function chart() {
  const inputs = hotInputs();
  const day = latestDay(inputs);
  return day == null ? null : hotChart(inputs, day);
}

/** The week's biggest falls (owner, 2026-11-20): the same seven days and floor as the chart, the other way. */
function drops() {
  const inputs = hotInputs();
  const day = latestDay(inputs);
  return day == null ? [] : hotDrops(inputs, day);
}

/** A row's buy data: the summary's cheapest in-stock offer per market (no shard read, no fetch). */
function buyItem(p: Product) {
  return {
    slug: p.slug,
    name: shortName(p.name),
    sub: [setById(p.setId)?.name, p.number].filter(Boolean).join(" · ") || undefined,
    img: p.image ? imageAt(p.image, "400w") : null,
    best: summaryOf(p.id).best,
  };
}

export function generateMetadata(): Metadata {
  const c = chart();
  const n = c?.rows.length ?? 0;
  const name = `${SITE.gameShort} ${n ? hotName(n) : "Hot 100"}`;
  const top = c?.rows[0];
  return {
    title: c && top ? `${name}: ${shortName(top.item.name)} leads, up ${top.change.toFixed(1)}% (week to ${dayLabel(c.day)})` : `${SITE.gameShort} Hot 100: this week's biggest price risers`,
    description: `The ${SITE.game} products whose TCGplayer market price rose most in the last seven days, ranked, with each one's place on last week's chart, and the biggest drops. From ${SITE.name}'s daily price history.`,
    // No `images` key: the sibling opengraph-image.tsx is the preview.
    alternates: { canonical: "/hot-100" },
    openGraph: { type: "website", siteName: SITE.name, url: "/hot-100" },
    twitter: { card: "summary_large_image" },
  };
}

export default function Hot100() {
  const c = chart();
  const rows = c?.rows ?? [];
  const n = rows.length;
  const name = `${SITE.gameShort} ${n ? hotName(n) : "Hot 100"}`;
  const top = rows[0];
  const falls = drops();
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="page-h1">{name}</h1>
        {/* Two lines on a phone, like the sentence it replaced: the chart starts on the first screen. */}
        <p className="mt-1 text-sm text-muted" data-answer="">
          {c && top ? <AnswerParts parts={hotLine(top, dayLabel(c.day))} /> : `The ${SITE.game} products whose price rose most, biggest rise first.`}
        </p>
        <RegionLine />
        <TitleAds />
      </div>
      {n > 0 && (
        // "Shop the top risers" (boardroom, 2026-11-20): the week's top three with the cheapest price in the visitor's
        // market and a buy button each, before the chart. Not on a phone: the chart's own first rows say the same there.
        <div className="hidden sm:block">
          <SealedQuickBuy
            title="Shop the top risers"
            from="hot_quickbuy"
            items={rows.slice(0, 3).map((r) => ({
              id: r.item.id,
              slug: r.item.slug,
              name: shortName(r.item.name),
              image: r.item.image ? imageAt(r.item.image, "200w") : null,
              best: summaryOf(r.item.id).best,
              stores: summaryOf(r.item.id).listedSources,
            }))}
          />
        </div>
      )}
      {!n ? (
        <p className="card-surface p-5 text-sm text-muted">Not enough price history yet: the chart appears after a week of daily prices.</p>
      ) : (
        <Chart>
          {rows.slice(0, HOT_FIRST).map((r) => (
            <Row key={r.item.id} r={r} move={moveLabel(r, c!.lastWeekSize)} lastRank={r.lastRank} />
          ))}
        </Chart>
      )}
      {/* Owned audience (2026-11-20): the week's drops by email or the Discord, after the first ten rows (components/KeepUpStrip.tsx). */}
      {SITE.priceAlerts && <KeepUpStrip site={SITE.key} siteName={SITE.name} discordHref={SITE.discordInvite} buttonClassName="btn-primary" />}
      {n > HOT_FIRST && (
        <Chart start={HOT_FIRST + 1}>
          {rows.slice(HOT_FIRST).map((r) => (
            <Row key={r.item.id} r={r} move={moveLabel(r, c!.lastWeekSize)} lastRank={r.lastRank} />
          ))}
        </Chart>
      )}
      {falls.length > 0 && (
        <section className="flex flex-col gap-2" aria-labelledby="drops">
          <h2 id="drops" className="text-lg font-bold">Biggest drops this week</h2>
          <p className="text-sm text-muted">The same seven days the other way: products worth $3 or more whose TCGplayer market price fell most, biggest fall first.</p>
          <Chart>
            {falls.map((r) => (
              <Row key={r.item.id} r={r} />
            ))}
          </Chart>
        </section>
      )}
      <ShareButton path="/hot-100" name={name} medium="movers" text={top ? `${name}: ${shortName(top.item.name)} is #1, up ${top.change.toFixed(1)}% this week` : `This week's ${SITE.gameShort} ${hotName(100)}`} />
      <p className="text-sm text-muted">
        How it works: each product&apos;s TCGplayer market price today against the same price seven days ago, from the price history we record every day. Products worth $3 or more; a chart is only as long as the week&apos;s real risers. The Buy button shows the cheapest copy in stock in your market now, or TCGplayer&apos;s when no store there has it. ▲ and ▼ compare with last week&apos;s chart, worked out the same way; NEW was not on it.{" "}
        <Link className="link" href="/movers">Every riser and faller →</Link>
      </p>
    </div>
  );
}

function Chart({ start, children }: { start?: number; children: ReactNode }) {
  return (
    <ol start={start} className="card-surface divide-y divide-line px-3 sm:px-4">
      {children}
    </ol>
  );
}

/**
 * One line of the chart: its place, the photo and whole name (the product's page), the market price that moved, and Buy with the
 * cheapest copy in stock. A drop has no `move`: last week's place is worked out for the risers only.
 */
function Row({ r, move, lastRank }: { r: Omit<HotRow<Product>, "lastRank">; move?: string | null; lastRank?: number | null }) {
  const p = r.item;
  const game = lineOfSet(setById(p.setId))?.short;
  return (
    <li className="flex items-center gap-2.5 py-2.5 sm:gap-4">
      <span className="flex w-7 shrink-0 flex-col items-center sm:w-10">
        <span className="font-display text-base font-bold leading-5 tabular-nums sm:text-lg">{r.rank}</span>
        {move && (
          <span className={`whitespace-nowrap text-[10px] font-semibold tabular-nums ${move === "NEW" || move.startsWith("▲") ? "text-up" : move.startsWith("▼") ? "text-down" : "text-muted"}`} title={lastRank ? `#${lastRank} last week` : undefined}>
            {move}
          </span>
        )}
      </span>
      <Link href={`/card/${p.slug}`} className="flex min-w-0 flex-1 items-center gap-2.5 hover:underline sm:gap-4">
        {p.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageAt(p.image, "200w")!} alt={p.name} width={56} height={56} loading="lazy" className="h-14 w-14 shrink-0 object-contain" />
        ) : (
          <span className="h-14 w-14 shrink-0 rounded bg-raised" aria-hidden="true" />
        )}
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold leading-snug [overflow-wrap:anywhere]">{shortName(p.name)}</span>
          {game && <span className="block text-xs text-muted">{game}</span>}
        </span>
      </Link>
      <span className="flex shrink-0 flex-col items-end text-sm">
        <span className="font-semibold tabular-nums" title="TCGplayer market price">{money(r.cents)}</span>
        <span className={`text-xs font-semibold tabular-nums ${r.change > 0 ? "text-up" : "text-down"}`}>{pct(r.change)}</span>
        <HotBuy item={buyItem(p)} />
      </span>
    </li>
  );
}
