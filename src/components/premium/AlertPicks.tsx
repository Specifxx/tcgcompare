import { PriceAlert } from "@/components/PriceAlert";
import { popularBoxes } from "@/lib/popular-boxes";
import { priceOf } from "@/lib/data";
import { lowestByMarket } from "@/lib/alert-feed";
import { imageAt } from "@/lib/image";
import { SITE } from "@/site.config";

/**
 * While the list is empty, three of today's most in-demand booster boxes, each with the product page's own alert (one tap for a
 * signed-in member; weekly usage thread, 16 Dec 2026). A new member who signs in from the "price alerts" prompt lands here, and
 * an empty list gave them nothing to do. The profile page shows the same picks while the member has no alert. Picks come from the build's data (lib/popular-boxes.ts), the same as the home page.
 */
export function AlertPicks({ from }: { from: "watches" | "profile" }) {
  const picks = SITE.priceAlerts ? popularBoxes(3) : [];
  if (!picks.length) return null;
  return (
    <section className="card mt-4 p-4" aria-labelledby={`picks-${from}`}>
      <h2 id={`picks-${from}`} className="font-semibold">Start with one: today&rsquo;s most popular boxes</h2>
      <ul className="mt-3 grid gap-4">
        {picks.map((p) => (
          <li key={p.id} className="flex gap-3">
            {p.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={imageAt(p.image, "200w") ?? undefined} alt={p.name} width={48} height={48} loading="lazy" className="h-12 w-12 shrink-0 rounded object-contain" />
            ) : null}
            <div className="min-w-0 flex-1">
              <a href={`/card/${p.slug}`} className="text-sm font-semibold hover:underline">
                {p.name}
              </a>
              <PriceAlert site={SITE.key} productId={p.id} prices={lowestByMarket(priceOf(p.id).offers)} defaultOpen={false} from={from} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
