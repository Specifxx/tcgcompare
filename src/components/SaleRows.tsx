import Link from "@/components/Link";
import { money } from "@/lib/format";
import { imageAt } from "@/lib/image";
import { shortName } from "@/lib/names";
import { lineOfSet } from "@/lib/lines";
import { setById } from "@/lib/data";
import { sourceNameServer } from "@/lib/sources";
import type { Offer, Product } from "@/lib/site-types";

/** One deal: whose price it is, how far under it is, and what it is measured against in words ("middle of 28 stores: £149.99"). */
export interface SaleRow {
  p: Product;
  offer: Offer;
  saving: number;
  against: string;
}

/**
 * The sale pages' list, the same on a phone and a computer: photo, name, store, what the price is measured against, the price and how far
 * under it is. Nothing lies beyond the screen's edge (2026-12-23: it was a table 520 px wide, and a phone showed neither the store nor the
 * saving). A row opens the product's page, where every store stands.
 */
export function SaleRows({ rows }: { rows: readonly SaleRow[] }) {
  return (
    <ul className="card-surface divide-y divide-line px-3 sm:px-4">
      {rows.map(({ p, offer, saving, against }) => {
        const name = shortName(p.name);
        const game = lineOfSet(setById(p.setId))?.short;
        return (
          <li key={p.id}>
            <Link href={`/card/${p.slug}`} className="group/row flex items-center gap-3 py-2.5 sm:gap-4">
              {p.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={imageAt(p.image, "200w")!} alt={name} width={56} height={56} loading="lazy" decoding="async" className="h-14 w-14 shrink-0 object-contain" />
              ) : (
                <span className="h-14 w-14 shrink-0 rounded bg-raised" aria-hidden="true" />
              )}
              <span className="min-w-0 flex-1 text-xs text-muted">
                <span className="block text-sm font-semibold leading-snug text-ink [overflow-wrap:anywhere] group-hover/row:underline">{name}</span>
                <span className="block">
                  {game && `${game} · `}
                  {sourceNameServer(offer)}
                </span>
                <span className="block">{against}</span>
              </span>
              <span className="flex shrink-0 flex-col items-end tabular-nums">
                <span className="font-semibold">{money(offer.cents, offer.currency)}</span>
                <span className="text-xs font-semibold text-up">{saving}% under</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
