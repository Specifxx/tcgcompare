import Link from "@/components/Link";
import { hubItem } from "@/lib/game-hubs";
import { gameHeadline, headlineItem } from "@/lib/hub-snippet";
import { todayIso } from "@/lib/preorders";
import { storeName } from "@/lib/share";
import { money } from "@/lib/format";
import type { Product } from "@/lib/site-types";

export function HubOffer({ products, game = false }: { products: Product[]; game?: boolean }) {
  const items = products.map(p => ({ ...hubItem(p), slug: p.slug }));
  const h = (game ? gameHeadline : headlineItem)(items, todayIso());
  if (!h) return null;
  return (
    <Link href={`/card/${h.item.slug}`} prefetch={false}
      className="mt-3 flex min-h-12 flex-wrap items-center justify-between gap-2 rounded-xl border border-line p-3 text-sm hover:border-brand">
      <span>
        <span className="block text-xs text-muted">In stock in the US · before shipping</span>
        <span className="font-semibold">{h.item.name}</span>
      </span>
      <span className="tabular-nums">{money(h.offer.cents)} at {storeName(h.offer).trim()} · <span className="underline">Compare stores →</span></span>
    </Link>
  );
}
