"use client";
// The hero's shelf (owner, 2026-12-28: "just products, cards falling down … from blurred to unblurred", across the whole width): today's most
// opened products, one of each game first, fall out of focus from above the window and land sharp on one long shelf (styles/shop.css .shelf;
// CSS only, still under reduced motion). Each is one link to its product page with its cheapest price in the visitor's market. Every market's
// price is in the props (one cached page for everyone); the market is picked on hydration, as in SealedShelf.
import Link from "@/components/Link";
import { useMarket } from "@/components/ClientPrefs";
import { money } from "@/lib/format";
import type { HeroItem } from "@/lib/sealed-hero";

export function ShopShelves({ items }: { items: HeroItem[] }) {
  const { market } = useMarket();
  if (!items.length) return null;
  return (
    <ul className="shelf" aria-label="Most popular today">
      {items.map((i, n) => {
        const price = i.prices[market];
        return (
          <li key={i.id} className="shelf-drop">
            <Link href={`/card/${i.slug}`} data-qv={i.slug} data-qv-name={i.name} data-qv-sub={i.set ?? undefined} data-qv-img={i.image ?? undefined} className="ticket">
              <span className="ticket-photo">
                {/* A phone asks for the 200px copies; what a phone never shows waits. */}
                {i.image && (
                  <img src={i.image} srcSet={`${i.image.replace(/_400w\.jpg$/, "_200w.jpg")} 200w, ${i.image} 400w`} sizes="(max-width: 639px) 100px, 220px" alt={i.name} width={240} height={240} loading={n < 6 ? "eager" : "lazy"} decoding="async" />
                )}
              </span>
              <span className="ticket-name" aria-hidden="true">
                {i.name}
              </span>
              <span className="ticket-price">{price ? money(price.cents, price.currency) : "\u00a0"}</span>
              {!!price?.stores && (
                <span className="ticket-stores">
                  {price.stores > 1 && <span>lowest of </span>}
                  {price.stores} {price.stores === 1 ? "store" : "stores"}
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
