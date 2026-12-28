import type { HeroItem } from "./sealed-hero";

/** Products on the hero's shelf (styles/shop.css .shelf): this many on a wide window, fewer as it narrows, three or six on a phone. */
export const SHELF_MAX = 9;

/**
 * The home page's shelf: products with a photo and a price in the default market, the most popular of each game first and then the next
 * most popular whatever its game.
 */
export function heroShelves(items: readonly HeroItem[]): HeroItem[] {
  const shown = items.filter((i) => i.image && i.prices.US);
  const games = new Set<string | null>();
  const leads = shown.filter((i) => !games.has(i.game) && games.add(i.game));
  return [...leads, ...shown.filter((i) => !leads.includes(i))].slice(0, SHELF_MAX);
}
