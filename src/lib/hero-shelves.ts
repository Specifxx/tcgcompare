import type { HeroItem } from "./sealed-hero";

/** The window's shelves, side by side (styles/shop.css .shelves). */
export const SHELVES = 3;
const PER_SHELF = 4;

/**
 * The home page's window: up to twelve products with a photo and a price in the default market, the most popular of each game first and
 * then the next most popular whatever its game. Whole shelves only, so no column ends short; under one full row there is no window.
 */
export function heroShelves(items: readonly HeroItem[]): HeroItem[] {
  const shown = items.filter((i) => i.image && i.prices.US);
  const games = new Set<string | null>();
  const leads = shown.filter((i) => !games.has(i.game) && games.add(i.game));
  const top = [...leads, ...shown.filter((i) => !leads.includes(i))].slice(0, SHELVES * PER_SHELF);
  return top.slice(0, top.length - (top.length % SHELVES));
}
