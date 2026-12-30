// Server side of the launch gallery (2026-12-30): data/launch/<slug>.json, read daily by scripts/launch-cards.ts. Under MIN_CARDS there is
// no gallery at all: a page never opens with an empty one. A card's shop link is TCGplayer's page, through /go like every buy link here.
import fs from "node:fs";
import path from "node:path";
import { goHref, tcgplayerAffiliateUrl } from "./affiliate";
import { orderLabel, toGallery, type LaunchRow } from "./launch-cards";
import { LAUNCHES } from "./launches";

export const MIN_CARDS = 6;

export function launchGallery(slug: string, page: string) {
  const launch = LAUNCHES.find((l) => l.slug === slug);
  const file = path.join(process.cwd(), "data", "launch", `${slug}.json`);
  if (!launch || !fs.existsSync(file)) return null;
  const rows = (JSON.parse(fs.readFileSync(file, "utf8")).cards as LaunchRow[]).filter((c) => c.pic);
  if (rows.length < MIN_CARDS) return null;
  return {
    launch,
    /** Different cards: an extended-art version has its card's number. */
    distinct: new Set(rows.map((r) => r.no)).size,
    order: orderLabel(rows),
    cards: toGallery(
      rows,
      (id) => ({ href: goHref({ url: tcgplayerAffiliateUrl(`https://www.tcgplayer.com/product/${id}`), source: "tcgplayer", market: "US" }, id, page), hrefLabel: "See it on TCGplayer · Ad", ad: true }),
      launch.fields.kind,
    ),
  };
}
