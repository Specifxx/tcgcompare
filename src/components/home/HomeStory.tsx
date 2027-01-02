import { historyThrough, priceOf, products, setById, storeLowsOf, worthFeaturing } from "@/lib/data";
import { money } from "@/lib/format";
import { rankProducts } from "@/lib/home-demand";
import { sealedInSet } from "@/lib/hubs";
import { imageAt } from "@/lib/image";
import { shortName } from "@/lib/names";
import { pickStory, storyLine, storyRows, tryWords, type Story, type StoryOffer } from "@/lib/price-story";
import { isPreorder } from "@/lib/preorders";
import { CURRENCY, MARKET_LABEL, MARKETS, type Market, type Product } from "@/lib/site-types";
import { SITE } from "@/site.config";
import { MovingTiles, type TilePic } from "./MovingTiles";
import { PriceStory } from "./PriceStory";

/** Products read in a market before the scene settles for one whose price line never moved. */
const TRIES = 5;
const DAYS = 90;
const NOT_A_STORE = new Set<string>(["ebay", "amazon", "tcgplayer"]);
const STORE_NAME: Record<string, string> = Object.fromEntries(SITE.stores.map((s) => [s.key, s.name]));

/** What each store in the market asks today, in its own currency: never eBay, TCGplayer or Amazon, never a pre-order or an old price. */
const openOffers = (p: Product, m: Market): StoryOffer[] =>
  priceOf(p.id).offers.filter((o) => o.market === m && o.currency === CURRENCY[m] && o.inStock && !o.preorder && !o.stale && !NOT_A_STORE.has(o.source)).map((o) => ({ store: STORE_NAME[o.source] ?? o.source, cents: o.cents }));

/** A set as a shopper types it: without its number ("ME06: Delta Reign") or its print run ("… - Retail"). */
const typed = (name: string) => name.replace(/^[A-Z]{1,5}-?\d*: /, "").replace(/ - .*$/, "");

const low = (offers: StoryOffer[]) => Math.min(...offers.map((o) => o.cents));

/** Released sealed products, the ones people open most first. */
const wanted = (): Product[] =>
  rankProducts(
    products().filter((p) => {
      const set = setById(p.setId);
      return p.kind === "sealed" && p.sealedType !== "Insert" && p.image && worthFeaturing(p.id) && set && !isPreorder(set);
    }),
  );

function storyOf(p: Product, m: Market): Story | null {
  const cash = (cents: number) => money(cents, CURRENCY[m]);
  const open = openOffers(p, m);
  const rows = storyRows(open, cash);
  const set = setById(p.setId);
  if (!rows || !set) return null;
  const others = sealedInSet(set.id)
    .filter((o) => o.id !== p.id && o.sealedType !== "Insert")
    .map((o) => ({ p: o, offers: openOffers(o, m) }))
    .filter((o) => o.offers.length > 0);
  const seen = new Map(storeLowsOf(p)[m] ?? []);
  const last = historyThrough();
  return {
    name: shortName(p.name),
    img: imageAt(p.image, "200w"),
    href: `/card/${p.slug}`,
    query: typed(set.name).toLowerCase(),
    hits: [{ p, offers: open }, ...others.slice(0, 4)].map((o) => ({ name: shortName(o.p.name), img: imageAt(o.p.image, "200w"), price: cash(low(o.offers)) })),
    rows,
    stores: new Set(open.map((o) => o.store)).size,
    place: m === "US" || m === "UK" ? `the ${MARKET_LABEL[m]}` : MARKET_LABEL[m],
    line: storyLine(Array.from({ length: DAYS }, (_, i) => seen.get(last - DAYS + 1 + i) ?? null), cash),
  };
}

/** The products that drift past in the tiles: the most wanted of each kind in turn, so a case, a box, a pack and a deck are all there. */
function tilePics(ranked: Product[]): TilePic[] {
  const kinds = new Map<string, Product[]>();
  for (const p of ranked) kinds.set(p.sealedType ?? "", [...(kinds.get(p.sealedType ?? "") ?? []), p]);
  const lists = [...kinds.values()];
  return Array.from({ length: 18 }, (_, i) => lists.map((l) => l[i]))
    .flat()
    .filter((p): p is Product => !!p)
    .slice(0, 18)
    .map((p) => ({ name: shortName(p.name), img: imageAt(p.image, "200w") }))
    .filter((p): p is TilePic => !!p.img);
}

/** The scroll story under the ads (owner, 2026-12-29): what the site does, on one real product a market. */
export function HomeStory({ className }: { className?: string }) {
  const ranked = wanted();
  const stories: Partial<Record<Market, Story>> = {};
  for (const m of MARKETS) {
    const found: Story[] = [];
    for (const p of ranked) {
      const s = storyOf(p, m);
      if (s && found.push(s) >= TRIES) break;
    }
    const story = pickStory(found);
    if (story) stories[m] = story;
  }
  const first = stories.US ? "US" : Object.keys(stories)[0];
  if (!first) return null;
  return (
    <div className={className}>
      <PriceStory stories={stories} first={first} site={SITE.name} hint="Type a set, a box, a pack or a case. Matches show before you press Enter." />
      <MovingTiles
        stories={stories}
        first={first}
        pics={tilePics(ranked)}
        browse={{ href: "/sealed", label: "Browse everything" }}
        collection={{ href: "/collection", label: "Start a collection" }}
        scan={{ href: "/singles/scan", label: "Open the scanner", img: "https://tcgplayer-cdn.tcgplayer.com/product/22800_200w.jpg", name: "Dark Magician", note: "Point your phone at a Yu-Gi-Oh! or One Piece card, in the browser, and see what it has been selling for." }}
      />
    </div>
  );
}

/** The searches to try under the hero's box: the sets people open most, then two kinds of product. */
export function heroTries(): string[] {
  const names = wanted().slice(0, 12).map((p) => typed(setById(p.setId)?.name ?? ""));
  return tryWords([...tryWords(names, 2), "Booster pack", "Booster box case"]);
}
