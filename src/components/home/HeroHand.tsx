"use client";
// The hero's hand of products (owner, 2026-12-25: "one massive screen … much better scroll animations"): today's most-opened boxes, one
// a game first so the hand says what this site is, fanned in 3D on lit cards. Each is one link to its product page with its cheapest
// price in the visitor's market. Every market's price is in the props (one cached page for everyone); the market is picked on hydration,
// as in SealedShelf. The motion is CSS only (globals.css, `show:start`).
import type { CSSProperties } from "react";
import Link from "@/components/Link";
import { useMarket } from "@/components/ClientPrefs";
import { money } from "@/lib/format";
import type { HeroItem } from "@/lib/sealed-hero";

export function HeroHand({ items }: { items: HeroItem[] }) {
  const { market } = useMarket();
  if (!items.length) return null;
  const mid = Math.floor(items.length / 2);
  return (
    <ul className="show-hand" aria-label="Most popular today">
      {items.map((i, n) => {
        const price = i.prices[market];
        return (
          <li key={i.id} style={{ "--i": n - mid, "--a": Math.abs(n - mid) } as CSSProperties}>
            <Link href={`/card/${i.slug}`} data-qv={i.slug} data-qv-name={i.name} data-qv-sub={i.set ?? undefined} data-qv-img={i.image ?? undefined} className="show-card">
              {/* On a phone only the middle card asks for the 400px copy, so the five together stay near 100 KB. */}
              {i.image && (
                <img
                  src={i.image}
                  srcSet={`${i.image.replace(/_400w\.jpg$/, "_200w.jpg")} 200w, ${i.image} 400w`}
                  sizes={`(max-width: 767px) ${n === mid ? 100 : 66}px, 240px`}
                  alt={i.name}
                  width={240}
                  height={240}
                  decoding="async"
                />
              )}
              <span className="show-name" aria-hidden="true">
                {i.name}
              </span>
              <span className="show-price">{price ? money(price.cents, price.currency) : "\u00a0"}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
