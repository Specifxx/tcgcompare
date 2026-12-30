import type { Launch } from "./launch-cards";

/** The sets with a card gallery now (scripts/launch-cards.ts reads their cards from TCGplayer's list every day). */
export interface SiteLaunch extends Launch {
  /** The set, as the gallery's heading and picture texts say it. */
  name: string;
  colourLabel: string;
  swatches?: Record<string, string>;
}

export const LAUNCHES: readonly SiteLaunch[] = [
  {
    slug: "immortal-phoenix",
    name: "Immortal Phoenix",
    colourLabel: "Attribute",
    groups: [{ category: 2, group: 24944 }],
    fields: { colour: "Attribute", type: ["Card Type", "MonsterType"], kind: "rarity", stats: [["Attack", "ATK {}"], ["Defense", "DEF {}"], ["LinkRating", "Link {}"]], text: ["Description"] },
    top: ["Starlight Rare", "Collector's Rare", "Secret Rare", "Ultra Rare", "Super Rare", "Rare"],
    until: "2027-03-01",
  },
];
