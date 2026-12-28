"use client";
// The home page's window (owner, 2026-12-28: "a lot more clean and usable"; 2026-12-25: "one massive screen … more scroll animations"):
// today's most-opened products on three shelves, one of each game first so the window says what this shop sells. Each is one link to its
// product page with its cheapest price in the visitor's market. Every market's price is in the props (one cached page for everyone); the
// market is picked on hydration, as in SealedShelf. The shelves slide against each other as the page scrolls (styles/shop.css .shelf-col).
import Link from "@/components/Link";
import { useMarket } from "@/components/ClientPrefs";
import { money } from "@/lib/format";
import { SHELVES } from "@/lib/hero-shelves";
import type { HeroItem } from "@/lib/sealed-hero";

export function ShopShelves({ items }: { items: HeroItem[] }) {
  const { market } = useMarket();
  if (!items.length) return null;
  return (
    <div className="shelves" role="group" aria-label="Most popular today">
      {Array.from({ length: SHELVES }, (_, col) => (
        <ul key={col} className="shelf-col">
          {items.map((i, n) => {
            if (n % SHELVES !== col) return null;
            const price = i.prices[market];
            return (
              <li key={i.id}>
                <Link href={`/card/${i.slug}`} data-qv={i.slug} data-qv-name={i.name} data-qv-sub={i.set ?? undefined} data-qv-img={i.image ?? undefined} className="ticket">
                  <span className="ticket-photo">
                    {/* A phone asks for the 200px copies, so the window stays near 100 KB there; the last shelf row waits until it is near. */}
                    {i.image && (
                      <img
                        src={i.image}
                        srcSet={`${i.image.replace(/_400w\.jpg$/, "_200w.jpg")} 200w, ${i.image} 400w`}
                        sizes="(max-width: 639px) 100px, 220px"
                        alt={i.name}
                        width={240}
                        height={240}
                        loading={n < SHELVES * 2 ? "eager" : "lazy"}
                        decoding="async"
                      />
                    )}
                  </span>
                  <span className="ticket-name" aria-hidden="true">
                    {i.name}
                  </span>
                  <span className="ticket-price">{price ? money(price.cents, price.currency) : " "}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      ))}
    </div>
  );
}
