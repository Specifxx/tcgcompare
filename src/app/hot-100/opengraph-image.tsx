// The Hot 100's link picture: the week's biggest rises beside its biggest drops, from the same hotChart and hotDrops the page
// lists (owner, 2026-11-20: a Reddit link post shows this picture, and a reader asked for "the biggest drops"). Real product
// photos since 2026-12-22 (lib/og/list-card.tsx). Kept a day: the numbers change with a release.
import { SITE } from "@/site.config";
import { hotInputs } from "@/lib/data";
import { money } from "@/lib/format";
import { shortName } from "@/lib/names";
import { dayLabel, hotChart, hotDrops, hotName, latestDay } from "@/lib/hot100";
import { listCard, OG_SIZE, type ListRow } from "@/lib/og/list-card";
import type { Product } from "@/lib/site-types";

export const runtime = "nodejs";
export const revalidate = 86400;
export const alt = `${SITE.gameShort} Hot 100: this week's biggest price rises and drops on ${SITE.name}`;
export const size = OG_SIZE;
export const contentType = "image/png";

const row = (r: { item: Product; cents: number; change: number }): ListRow => ({ name: shortName(r.item.name), image: r.item.image ?? null, change: r.change, price: money(r.cents) });

export default function Image() {
  const inputs = hotInputs();
  const day = latestDay(inputs);
  const c = day == null ? null : hotChart(inputs, day);
  const n = c?.rows.length ?? 0;
  return listCard({
    title: `${SITE.gameShort} ${n ? hotName(n) : "Hot 100"}`,
    day: c ? dayLabel(c.day) : null,
    ups: (c?.rows ?? []).slice(0, 3).map(row),
    downs: day == null ? [] : hotDrops(inputs, day, { max: 3 }).map(row),
  });
}
