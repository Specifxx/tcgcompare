// The Instagram link-in-bio menu (/ig) for @tcgprices.app (owner, 2026-11-29: the @riftcompare account became one
// account for every card game, since DexCompare and MTG Compare are the biggest sites). Every link stays on this site
// (two-sides rule: a page carries at most one link to another site of ours, and that one is the footer's) and carries
// utm_source=instagram&utm_medium=social&utm_campaign=bio plus its own utm_content, so analytics shows which one people tap.
import { currentGiveaway, roundState } from "@/lib/giveaway";

export interface IgItem { slot: string; title: string; what: string; href: string; hot?: boolean }

/** The season's deals page, by the Sydney date (YYYY-MM-DD). */
export function dealsLink(day: string): IgItem {
  const md = day.slice(5);
  if (md >= "11-20" && md <= "12-01") return { slot: "deals", title: "Black Friday card deals", what: "Every store's sale, cheapest first", href: "/black-friday", hot: true };
  if (md >= "12-02" && md <= "12-25") return { slot: "deals", title: "Christmas gift deals", what: "Booster boxes and gifts under the usual price", href: "/black-friday", hot: true };
  if (md >= "12-26" && md <= "12-31") return { slot: "deals", title: "Boxing Day card deals", what: "Every store's sale, cheapest first", href: "/boxing-day", hot: true };
  if (md >= "01-01" && md <= "01-20") return { slot: "deals", title: "January sales", what: "Every store's sale, cheapest first", href: "/january-sales", hot: true };
  return { slot: "deals", title: "Today's deals", what: "Sealed product under its usual price", href: "/sealed", hot: true };
}

/** The games a reel is most often about, in the order the menu lists them. */
export const IG_GAMES: { slot: string; title: string; slug: string }[] = [
  { slot: "pokemon", title: "Pokémon", slug: "pokemon" },
  { slot: "mtg", title: "Magic: The Gathering", slug: "magic-the-gathering" },
  { slot: "riftbound", title: "Riftbound", slug: "riftbound" },
  { slot: "onepiece", title: "One Piece", slug: "one-piece" },
  { slot: "yugioh", title: "Yu-Gi-Oh!", slug: "yugioh" },
  { slot: "lorcana", title: "Disney Lorcana", slug: "disney-lorcana" },
];

export function igItems(day: string, now: Date = new Date()): IgItem[] {
  const items: IgItem[] = [dealsLink(day)];
  items.push({ slot: "preorders", title: "Pre-orders", what: "New sets, cheapest store first", href: "/preorders" });
  items.push({ slot: "movers", title: "Price movers", what: "What went up and down this week", href: "/movers" });
  const g = currentGiveaway(now);
  if (roundState(g, now) === "open") items.push({ slot: "giveaway", title: g.title, what: "Free to enter, worldwide", href: "/giveaway" });
  return items;
}

export function tagged(href: string, slot: string): string {
  const q = `utm_source=instagram&utm_medium=social&utm_campaign=bio&utm_content=${slot}`;
  return `${href}${href.includes("?") ? "&" : "?"}${q}`;
}
