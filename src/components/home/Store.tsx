import Link from "@/components/Link";
import type { ReactNode } from "react";

// The home page's two frames (owner, 2026-12-28: TCG Prices has its own page engine; DECISIONS.md): the shop window and a shelf under it.
// Server components; the prices inside are the market-picking islands (ShopShelves, SealedShelf, DealGrid). Drawn by styles/shop.css.

/**
 * The shop window: ONE FULL SCREEN (owner, 2026-12-25: "just one massive screen, and it filled up the entire screen"). The words and the
 * search in the middle, `ad` (HeroAd: a display case each side), `shelves` (today's most-opened products, ShopShelves) along the foot from
 * edge to edge, and `sign` (the giveaway) small at the top right.
 */
export function ShopWindow({ children, shelves, ad, sign, className = "" }: { children?: ReactNode; shelves?: ReactNode; ad?: ReactNode; sign?: ReactNode; className?: string }) {
  return (
    <section className={`shop-window ${className}`}>
      <div className="shop-window-in">
        <div className="shop-words">{children}</div>
        {ad}
      </div>
      {shelves}
      {sign}
    </section>
  );
}

export interface Way {
  href: string;
  label: string;
}

/** The few pages most visitors want next, as one line of links under the search. */
export function WaysIn({ links, label }: { links: Way[]; label: string }) {
  return (
    <ul className="shop-ways" aria-label={label}>
      {links.map((l) => (
        <li key={l.href}>
          <Link href={l.href}>{l.label}</Link>
        </li>
      ))}
    </ul>
  );
}

/** A shelf: its title (an h2 of the page), a "See all" link, one line on what the prices are, then the products. */
export function Row({ id, title, href, linkLabel, note, children }: { id: string; title: string; href: string; linkLabel: string; note?: ReactNode; children: ReactNode }) {
  return (
    <section className="shop-row" aria-labelledby={id}>
      <div className="shop-row-head">
        <h2 id={id} className="shop-row-title">
          {title}
        </h2>
        <Link href={href} className="shop-row-all">
          {linkLabel} <span aria-hidden="true">→</span>
        </Link>
      </div>
      {note && <p className="shop-row-note">{note}</p>}
      {children}
    </section>
  );
}
