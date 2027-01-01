// Types shared by the engine and src/site.config.ts.
import type { FamilySiteId } from "./family-network";
import type { SetEdition } from "@/lib/import/match";

export type Market = "US" | "UK" | "CA" | "AU" | "EU" | "SG";
export const MARKETS: Market[] = ["US", "UK", "CA", "AU", "EU", "SG"];
export const CURRENCY: Record<Market, string> = {
  US: "USD",
  UK: "GBP",
  CA: "CAD",
  AU: "AUD",
  EU: "EUR",
  SG: "SGD",
};
export const MARKET_LABEL: Record<Market, string> = {
  US: "United States",
  UK: "United Kingdom",
  CA: "Canada",
  AU: "Australia",
  EU: "Europe",
  SG: "Singapore",
};

export interface StoreConfig {
  key: string;
  name: string;
  /** Origin, no trailing slash. */
  base: string;
  market: Market;
  /** Shopify collection handles that hold this game's products. */
  collections: string[];
  kind: "singles" | "sealed" | "both";
  /** Shopify Markets country to request prices in (defaults from market). */
  country?: string;
}

export interface SisterSite {
  name: string;
  url: string;
  game: string;
  /** Link text: what a searcher types ("Riftbound card prices"), the site's
   *  name after it. Without one the name is the link. */
  anchor?: string;
  /** The sister site's own search for a query, `{q}` replaced by it (its
   *  SearchAction target). Card games only: the "Searching another game?"
   *  line under /cards search results (components/FamilySearch.tsx). */
  search?: string;
}

export interface GameLine {
  /** Short stable id, stored on each set ("ua"). */
  id: string;
  /** Display name ("Dragon Ball Super Fusion World"). */
  name: string;
  /** Menu label ("Fusion World"). */
  short: string;
  /** URL segment of its hub: /games/<slug>. */
  slug: string;
  tcgcsvCategoryId: number;
  tcgplayerSlug: string;
  /** Words every eBay search for this game starts with. */
  ebayQuery: string;
  /** One or two sentences for the hub and the homepage tile. */
  blurb: string;
  /** Accent colour of the game's tile and chips. */
  color: string;
  /** The game's own wordmark, /games/<id>.webp, only from a public-domain file (DECISIONS.md 2026-11-14). Left out, the
   *  tile keeps its plain icon. Identifies the game; never decoration, never official-looking copy beside it. */
  logo?: string;
  /** How an Amazon title names this game (scripts/amazon-asins.ts, lib/import/amazon-match.ts): it must carry every
   *  word of one `any` phrase and no whole `not` phrase. A title that names no game, or another game too, is refused.
   *  Left out, the game's products are never matched on Amazon. */
  amazon?: { any: string[]; not?: string[] };
  /** Our own crawl (lib/import/crawl.ts), only for a game no sister site covers: the words a store's collection handle
   *  or title uses for this game (every word of one `any` phrase, no whole `not` phrase). Left out, never crawled. */
  crawl?: { any: string[]; not?: string[] };
  /** The same words for a game a sister site covers: used ONLY for the stores of data/crawl/own-stores.json, which no
   *  sister reads (lib/import/crawl.ts). Never read for a store a sister lists, except under `gapCrawl`. */
  ownCrawl?: { any: string[]; not?: string[] };
  /** A sister's game whose sister lists few stores (2026-11-18): its `ownCrawl` words are also read at a store of the
   *  directory the covering sister does NOT list, in the slots the uncovered games leave (crawl-run.ts runProbe). A
   *  store the sister lists is never read for it, and a sister's own row for a product and store always wins. */
  gapCrawl?: boolean;
  /** Booster boxes in every sealed booster box case of this game (lib/case-boxes.ts), only where shops say the same number for each set.
   *  Turns on the game page's "by the case" block and the price per box. Left out, no count is shown unless the title states one. */
  boxesPerCase?: number;
  /** Games whose collections a shop also files this game's products under (2026-11-20: a shop's "Dragon Ball Super"
   *  collection, claimed by DBS Masters, holds Fusion World boxes too). A listing read there for that game is taken
   *  for THIS game only by its own TCGplayer id (pickId, every check unchanged), and only at a store this game's
   *  covering sister does not list (the gap rule): lib/import/crawl.ts `takeCrawl`, `PickContext.alsoTake`. */
  alsoIn?: string[];
  /** Phrases this game numbers its sets with in TCGplayer's set names ("Booster Set" for "Booster Set 4: Endless
   *  Wars"), when product names and shop titles leave them out. The crawl and Amazon matchers read the phrase and its
   *  number as a code of the set (lib/import/match.ts splitSetCode), so a title need not spell it and one naming
   *  another number is refused. Off by default. DECISIONS.md 2026-11-27. */
  numberedSets?: string[];
  /** Series names this game puts in front of TCGplayer's set names ("Divine Champions" for "Divine Champions:
   *  Snowshade", "UniVersus" for "UniVersus: My Hero Academia: Girl Power"), when product names and shop titles leave
   *  them out. The crawl and Amazon matchers drop the series from the words a title needs (lib/import/match.ts
   *  splitSetCode). Off by default. DECISIONS.md 2026-11-28. */
  seriesSets?: string[];
  /** How sellers write this game's titles, read by the eBay title rules (lib/import/ebay-title.ts, 2026-12-22). `series`:
   *  names of a whole block of sets that stand beside a set's own name ("Scarlet & Violet Journey Together"), so naming
   *  one is not naming another set. `short`: the short names sellers use, spelled out ("ETB" is "Elite Trainer Box").
   *  `kinds`: words that make another product of the same set when this product's name does not say them ("Gift" bundle).
   *  Spellings of one kind are split by "|" ("Mega Pack|Mega Booster Pack"). `optional`: words of TCGplayer's names that sellers
   *  leave out without meaning another product ("Marvel's"). `also`: other spellings of the game's own name ("yugioh"), taken off
   *  a title before its words are read. */
  titles?: { series?: string[]; short?: Record<string, string>; kinds?: string[]; optional?: string[]; also?: string[] };
  /** The publisher sells the same boxes in another language under the same names ("OP-13" is Japanese, Chinese and English), and a
   *  title rarely says which. eBay is then asked only for listings their seller filed as English (lib/import/ebay.ts). Leave it
   *  out for every other game: there an empty field is a seller who skipped it, not another language. DECISIONS.md 2026-12-23. */
  ebayEnglish?: boolean;
  /** How this game's players name it and its sets in a search (lib/game-seo.ts; Cardmarket's "metadata by game in the
   *  community's own words", DECISIONS.md 2026-11-18). `name` leads every set and product title ("One Piece", "MTG");
   *  `codes` adds the set code players type ("OP18", "GD06", "BT27"); `terms` swaps a product type for the word the
   *  community uses ("Elite Trainer Box" -> "ETB"). Left out, titles fall back to `short` with no code. */
  seo?: { name: string; codes?: boolean; terms?: Record<string, string> };
}

/** The sealed focus (lib/import/focus.ts): which sealed products keep a page. */
export interface FocusConfig {
  /** Product types that count as headline sealed (boxes, cases, trainer boxes, bundles, tins, collections, decks). */
  headlineTypes: string[];
  /** A headline product stays this many months after its set's release. */
  headlineMaxAgeMonths: number;
  /** Loose packs and everything else stay this long. */
  otherMaxAgeMonths: number;
  /** TCGplayer's market price must be at least this (US cents): it has sold, and is worth comparing. */
  minCents: number;
  /** This many stores in one market with it in stock keep a product whatever its age. */
  minStores: number;
  /** TCGplayer sets older than this are not read at all (fewer requests to TCGCSV every day), unless the last
   *  catalogue still has a page in them. */
  groupMaxAgeMonths: number;
  /** Catch-all TCGplayer groups (promos, Secret Lair, miscellaneous) read whatever their publishedOn says: their
   *  date is the group's, not their products'. */
  evergreenGroups?: number[];
}

export interface SiteConfig {
  key: string;
  name: string;
  shortName: string;
  wordmark: [string, string];
  game: string;
  gameShort: string;
  domain: string;
  /** Serve and link the bare domain (no `www.`); the default is www. */
  apexHost?: boolean;
  /** No longer read (owner, 2026-11-03): every homepage shows the one tabbed sealed shelf (components/home/SealedShelf.tsx). Kept so
   *  a site config that still sets it type-checks. */
  homeSealedHero?: boolean;
  /** The home page features only products worth at least this much (TCGplayer market, or a kit's median in-stock price), in
   *  cents: the shelf, the deals, the newest set's grid and the kits. Cheaper ones stay listed, searchable and linkable.
   *  Owner, 2026-11-12: feature the pricier items. DECISIONS.md. */
  featureMinCents?: number;
  /** The games the site-wide ads show when there is no fresh demand to order them by (lib/ad-games.ts). */
  adGames?: string[];
  tagline: string;
  description: string;
  keywords: string[];
  /** Hard-coded admins (owner request). ADMIN_EMAILS env adds to it. */
  adminEmails: string[];
  /** Public contact address, shown on the site. */
  supportEmail: string;
  /** This site's own never-expiring invite to the family's Discord hub (DECISIONS.md, 2026-11-20). Unset: no box. */
  discordInvite?: string;
  /** The card page's game-room box only, so its joins count apart from the footer and emails. */
  discordInviteRoomBox?: string;
  /** Deal Planet, the family's global deals server (2026-12-03): one small line in the footer's Discord box. */
  dealPlanetInvite?: string;
  /** Our Instagram account (owner, 2026-12-25: back to @riftcompare, @tcgprices.app from 29 Nov). */
  instagram?: string;
  /** Our Trustpilot business profile (owner verified the domain 2026-11-26). Linked on /about and /methodology, and listed
   *  in the Organization's sameAs so answer engines can tie reviews to this site. */
  trustpilot?: string;
  /** Private: where the ops monitor and form notifications go. Never rendered. */
  ownerEmail: string;
  /** Impact (affiliate network) site-verification id, rendered in every page's <head>. */
  impactSiteVerification?: string;
  /** Price alerts through RiftCompare's shared alert service (DECISIONS.md, 2026-11-02): the card page's
   *  "Email me when the price drops" form and /alert-feed.json. The site's `key` must be registered there. */
  priceAlerts?: boolean;
  /** The Store spotlight (owner, 2026-12-09 / 2026-12-11): a store's Ad-labelled box under the full product page's price table,
   *  drawn from RiftCompare's shared feed /api/sister-ads/<key>/spotlights. The site's `key` must be a SPOTLIGHT_SITES key there. */
  storeSpotlight?: boolean;
  /** The phone bottom nav: "optin" (?bn=1 only), "on" (everyone on a phone) or "off" (the rollback). */
  bottomNav?: "off" | "optin" | "on";
  /** "Ask our prices" (components/AskSheet.tsx): the bottom nav's Search tab opens it. No model, no cost. */
  ask?: boolean;
  /** The site's own Amazon US tracking ID (hard-coded, owner 2026-11-02); riftcompare-20 when unset. */
  amazonUsTag?: string;
  /** The site's own Amazon AU tracking ID in the owner's AU account (hard-coded, owner 2026-11-03); compareempire-22 when unset. */
  amazonAuTag?: string;
  tcgcsvCategoryId: number;
  tcgplayerSlug: string;
  ebay: {
    query: string;
    singlesCategoryId: string;
    sealedCategoryId: string;
    /** Never spend a call on a CARD the market prices under this (USD). Sealed is always eligible. */
    minPriceUsd: number;
    /** This site's share of the eBay app's daily Browse quota. */
    dailyBudget: number;
    runHourUtc: number;
  };
  /** "fraction" 42/204 (Lorcana), "code" GD02-048 (Gundam), "plain" 001 / B001
   *  (Cyberpunk TCG: three digits, an optional letter, nothing else), "ygo" LOB-EN005
   *  (set code, language, number; the language is part of the key). */
  numberStyle: "fraction" | "code" | "ygo" | "plain" | "series";
  /** Several games on one site (off by default): each is its own TCGplayer
   *  category, imported together into one catalogue. A set carries its game's
   *  `id` (SetInfo.line); each game gets a hub at /games/<slug>, and eBay
   *  searches and TCGplayer links use the game's own words. When set,
   *  `tcgcsvCategoryId`, `tcgplayerSlug` and `ebay.query` are only defaults. */
  lines?: GameLine[];
  /** A sentence naming the rights holder ("BandaiCompare is not affiliated with…"), shown in
   *  the footer, /about and /terms when the brand names a company (WargameCompare's rule). Off by default. */
  disclaimer?: string;
  /** "name" (default): the first product of a name keeps the bare slug.
   *  "name-number": every card's slug carries its number ("dark-magician-lob-en005"),
   *  for games that reprint one card in dozens of sets. Slugs are decided
   *  from the whole TCGplayer listing, before any catalogue floor, so they
   *  never change when a card crosses it. */
  slugStyle?: "name" | "name-number";
  /** Leave out cards (never sealed) whose every TCGplayer price is under
   *  this many US cents, except in sets released in the last 120 days.
   *  For games with tens of thousands of printings (data size, build size). */
  catalogMinCardCents?: number;
  /** Sealed product only (YGO Compare, owner 2026-11-06): the import keeps no single cards, every old card URL 301s
   *  to its set or /sealed (data/redirects/cards.json), and the card hubs and card tools are retired. */
  sealedOnly?: boolean;
  /** The sealed focus (lib/import/focus.ts). Off when unset. */
  catalogFocus?: FocusConfig;
  /** Cards under this TCGplayer price (US cents) stay out of the sitemap but
   *  remain crawlable through set pages. Default 50. A new domain with tens of
   *  thousands of card URLs gets few of them crawled; this points Google at
   *  the ones people search for. */
  sitemapMinCardCents?: number;
  /** TCGplayer extended fields shown on card pages, besides the engine's own. */
  extraAttrs?: string[];
  /** Game-specific sealed types, checked before the engine's defaults.
   *  Return "Insert" for anything that isn't sealed product (accessories). */
  sealedTypes?: [RegExp, string][];
  /** A store or eBay title that names a rarity must name the product's own
   *  (games where one card number exists in several rarities). */
  rarityMustAgree?: boolean;
  /** Extra ways sellers write a rarity: { "Quarter Century Secret Rare": ["QCSR", "QCScR"] }. */
  rarityAliases?: Record<string, string[]>;
  /** TCGplayer's rarity codes spelled out on the site and in matching:
   *  { C: "Common", IL: "Iconic Legend" }. A code not listed stays as is. */
  rarityNames?: Record<string, string>;
  /** One set printed in several editions under the same names (Cyberpunk
   *  TCG's Beta and Retail): see SetEdition in lib/import/match.ts. Off unless set. */
  setEditions?: SetEdition[];
  /** Booster boxes in one Booster Box Case (Lorcana 4, Cyberpunk 6), or per
   *  game on a multi-game site ({ ua: 16, fw: 12, dg: 12 }). An eBay listing of
   *  a Booster Box Case whose stated box counts are none of it ("Half Case (6
   *  boxes)" on a 12-box case) is another product. Off unless set. */
  caseUnits?: number | Record<string, number>;
  /** Booster packs in that case (Lorcana 96), the same shape: a case listing
   *  stating 40+ packs, none of them this ("Booster Case (48 Packs)": sleeved
   *  packs), is another product. Off unless set. */
  casePacks?: number | Record<string, number>;
  /** Markets outside the US where TCGplayer Direct ships this game's singles
   *  (the TCGplayer ad strip says so there). Off by default: say nothing we
   *  have not checked. TCGplayer Direct: AU since 2026-10-07 for Magic,
   *  Pokémon and Yu-Gi-Oh! singles. */
  tcgplayerDirectMarkets?: Market[];
  rarityOrder: string[];
  chaseRarities: string[];
  theme: {
    brand: string;
    brandLight: string;
    brandDark: string;
    accent: string;
    pageDark: string;
    /** ink-950 … ink-600, darkest first. */
    inkDark: [string, string, string, string, string, string];
    wordmarkGradient: string;
    /** Google Fonts family for headings, e.g. "Cinzel". */
    displayFont: string;
    /** "light" opens the site in the light theme (a visitor's own pick still wins). Off: dark. */
    defaultMode?: "light" | "dark";
    /** The light page colour, for the browser bar when defaultMode is "light". */
    pageLight?: string;
  };
  halloween: { headline: string; blurb: string };
  /** The Christmas line at the top of the home hero (1 November to Boxing Day): a short headline and the rest of the sentence, to /sealed. */
  christmas: { headline: string; blurb: string };
  stores: StoreConfig[];
  sisterSites: SisterSite[];
  /** This site in the Compare Empire network (lib/family-network.ts): which
   *  clusters its footer and "Also in this cluster" blocks draw from. */
  family: { id: FamilySiteId; /** Sister sites merged into this one (owner, 2026-11-26: BandaiCompare): never listed or tiled here, their URLs 301 here. */ merged?: FamilySiteId[]; /** Engine sisters whose in-stock sets are all read here whatever their age (YGO Compare: merged 2026-12-09, its own site again 2026-12-18, so the product pages gained then stay). */ wideSisters?: FamilySiteId[] };
  social: { reddit?: string; discord?: string };
  /** A model-kit section (/kits, /kit/<slug>), off unless set: plastic model
   *  kits compared across hobby shops by their JAN barcode (lib/kits.ts,
   *  scripts/import-kits.ts). Gundam Compare's Gunpla. */
  kits?: KitsConfig;
  /** Crawlable card hubs by one card attribute (/cards/<facet>/<slug>, with an
   *  index at /cards/<facet>): colour, card type, franchise, faction… Off unless
   *  set. Only values with at least `minItems` cards get a page (thin pages slow
   *  indexing of the rest), so the sitemap never lists a near-empty hub. */
  cardHubs?: CardHubConfig[];
}

export interface CardHubConfig {
  /** URL segment, e.g. "color". Never "rarity" (that hub is the engine's own). */
  facet: string;
  /** The key in Product.attrs, e.g. "Color". */
  attr: string;
  /** Singular and plural nouns for headings: ["colour", "colours"]. */
  noun: [string, string];
  /** Regex source that splits a multi-valued attribute ("Amethyst;Sapphire"); each
   *  part is trimmed and loses wrapping parentheses ("(Zeon)" → "Zeon"). */
  split?: string;
  /** Show "DARK" as "Dark". */
  titleCase?: boolean;
  /** Fewest cards a value needs for its own page (default 12). */
  minItems?: number;
  /** Values that never get a page (catch-alls like "Standard Characters"). */
  exclude?: string[];
  /** Page title wording, {v} = the value, {game} = SITE.gameShort. Default "{v} {game} cards". */
  title?: string;
  /** One sentence for the index page and the hub intro, e.g. "Every card belongs to one of five colours." */
  blurb?: string;
}

export interface KitsConfig {
  /** Nav and heading word: "Gunpla". */
  label: string;
  /** What the section is, in a sentence's middle: "Gunpla model kits". */
  noun: string;
  /** The kits' maker, for structured data and the disclaimer: "Bandai Spirits". */
  maker: string;
  /** JAN prefixes the maker's kits carry (Bandai: 4573102, 4549660, 4543112). */
  janPrefixes: string[];
  /** The JAN prefix the maker's own item numbers map to (lib/import/kits.ts
   *  janFromItemCode), so a shop that keys kits by item number still matches.
   *  Bandai Spirits: "4573102". */
  itemCodeJanPrefix?: string;
  /** eBay and Amazon search words put before a kit's name ("gunpla"). */
  searchPrefix: string;
  /** The section's link preview (a 2400×1260 file under public/), so a shared
   *  /kits link shows kits, not the card site. Unset: the site's image. */
  shareImage?: { url: string; alt: string };
  stores: KitStoreConfig[];
}

export interface KitStoreConfig {
  key: string;
  name: string;
  base: string;
  market: Market;
  /** Shopify collection handles holding the kits; for a Neto store, its
   *  category paths ("model-building/gundam-plastic-models/high-grade"). */
  collections: string[];
  country?: string;
  /** The shop's platform: Shopify (the default) or Neto/Maropost, read from
   *  its public category pages (lib/import/kits-neto.ts). */
  platform?: "shopify" | "neto";
}

// ── Pre-order pages (src/content/preorders.ts) ──────────────────────────────

export interface QA { q: string; a: string }

/** One release's copy for /preorders/<set slug>. Facts only from a dated source; anything unsure is left out. */
export interface PreorderSetCopy {
  /** HTML intro under the heading; a plain generated line when unset. */
  intro?: string;
  facts: { label: string; value: string }[];
  faq: QA[];
}

export interface PreorderCopy {
  /** The /preorders hub's intro (HTML). */
  intro: string;
  /** The hub's FAQ: questions about pre-ordering in general. */
  faq: QA[];
  /** Per release, keyed by the set's slug. A set without copy still gets a page from its data. */
  sets: Record<string, PreorderSetCopy>;
}

// ── Public data (data/public/*.json) ────────────────────────────────────────

export interface SetInfo {
  id: number; // TCGplayer groupId
  name: string;
  code: string; // abbreviation or slug
  slug: string;
  releasedOn: string | null; // ISO date
  productCount: number;
  upcoming: boolean;
  /** SITE.lines id of the set's game, on multi-game sites only. */
  line?: string;
}

export interface Product {
  id: number; // TCGplayer productId
  slug: string;
  name: string;
  kind: "card" | "sealed";
  setId: number;
  number: string | null;
  rarity: string | null;
  /** Extended fields worth showing (ink colour, type, cost…). */
  attrs: Record<string, string>;
  sealedType: string | null;
  image: string | null;
  tcgUrl: string;
  printings: string[];
  /** The barcode TCGplayer files for a sealed product (UPC-A, EAN-13 / JAN), check digit verified and unique in the
   *  catalogue (lib/gtin.ts); absent when TCGplayer has none. */
  upc?: string;
}

export interface Offer {
  source: string; // store key, "ebay" or "tcgplayer"
  market: Market;
  currency: string;
  cents: number;
  inStock: boolean;
  url: string;
  title: string;
  printing?: string; // "Foil", "Normal"…
  preorder?: boolean;
  shippingCents?: number | null;
  /** Measured shipping only (lib/store-shipping.ts): the dearest address's figure, when it differs from shippingCents (the cheapest). */
  shippingMaxCents?: number;
  /** Measured shipping only: the smallest measured item price at which every address was quoted free ("free at $X"). */
  shippingFreeAtCents?: number;
  /** Measured shipping only: the day the store's checkout was measured (YYYY-MM-DD). Absent: the offer's own postage (eBay). */
  shippingMeasuredAt?: string;
  /** When this offer's price was last checked (a carried TCGplayer low's date); absent means the run's own time (Meta.updatedAt). */
  checkedAt?: string;
  /** Past the TCGplayer age bound: the last price we have, with its last-checked time, never the best price (owner, 2026-12-02: keep expired TCGplayer data instead of an empty row). This site carries no eBay prices at all. */
  stale?: boolean;
}

export interface TcgPrice {
  market: number | null; // USD cents
  low: number | null;
  mid: number | null;
}

export interface PriceEntry {
  tcg: Record<string, TcgPrice>; // by printing
  offers: Offer[];
  /** 7-day change of the reference price, percent. */
  change7d: number | null;
  change30d: number | null;
}

export interface Catalog {
  generatedAt: string;
  sets: SetInfo[];
  products: Product[];
}

export interface Prices {
  generatedAt: string;
  byId: Record<string, PriceEntry>;
}

export interface StoreStatus {
  ok: boolean;
  products: number;
  matched: number;
  at: string;
  error?: string;
}

export interface Meta {
  updatedAt: string;
  fx: Record<string, number>; // 1 USD = x currency
  stores: Record<string, StoreStatus>;
  ebay: { day: string; calls: number; budget: number; eligible: number; refreshed: number; at: string } | null;
  counts: { cards: number; sealed: number; offers: number; sets: number };
  /** Set when the sealed focus (SITE.catalogFocus) shaped this catalogue: tomorrow's import then
   *  treats catalog.json's products as yesterday's kept list (hysteresis). */
  sealedFocused?: boolean;
  /** Our sister sites whose store rows were read today (lib/import/sisters.ts). */
  /** `stores`: the store keys its rows carried; a sister that is down keeps `at` (its last fresh data) and says how many
   *  rows were `carried` from the previous import and how many products were `held` from the cull (lib/import/continuity.ts). */
  sisters?: Record<string, { ok: boolean; offers: number; products: number; at: string | null; error?: string; stores?: string[]; carried?: number; held?: number }>;
  /** Our own crawl of the games no sister covers (lib/import/crawl.ts): the run the import read, and what came of it. */
  crawl?: CrawlMeta;
  /** Upcoming products whose launch reference 3+ stores set (lib/import/sanity.ts heldLaunchReference): product id → the
   *  reference in USD cents, when 3+ stores last set it and which stores. Held a week, so one store leaving does not refuse the rest. */
  launchRefs?: Record<string, { cents: number; at: string; stores: string[] }>;
}

export interface CrawlMeta {
  /** When the last crawl run an import read was made, or null when there never was one. */
  at: string | null;
  /** Whether this import read a crawl run of its own (false: the crawl step failed or was skipped; `at` is the last one). */
  ran: boolean;
  /** Store-game entries in data/crawl/stores.json, and distinct stores among them. */
  listed: number;
  stores: number;
  /** Stores read to the end this run, and stopped (blocked, challenge, robots, budget…) by reason. */
  read: number;
  /** Stores not read to the end whose finished collections were still taken (the rest of their rows carried). */
  partial?: number;
  stopped: Record<string, number>;
  requests: number;
  budget: number;
  listings: number;
  /** Of `taken`, listings taken by title (own-list shops only, lib/import/crawl.ts pickByTitle). */
  titled?: number;
  /** Of `taken`, listings placed by the AI shadow pass (AI_SHADOW_LIVE=1, lib/import/crawl.ts pickByAi). */
  aiTaken?: number;
  /** Of `taken`, listings of a game read in another game's collection (GameLine.alsoIn). */
  alsoTaken?: number;
  /** Of `taken`, title or AI picks of an upcoming product kept by the stores' launch reference (lib/import/crawl.ts takeCrawl). */
  launchTaken?: number;
  taken: number;
  /** Listings refused, by pickId's reason. */
  refused: Record<string, number>;
  /** Refusals by "reason: detail", the 40 commonest (diagnostic). */
  refusedDetail?: Record<string, number>;
  /** Listings taken, by game line (diagnostic). */
  takenByLine?: Record<string, number>;
  /** Each crawled game's funnel, every market ("dbs") and the US ("dbs@US"): listings, taken, refused by reason (diagnostic). */
  lineFunnel?: Record<string, { listings: number; taken: number; refused: Record<string, number>; samples?: Record<string, string[]> }>;
  /** Offers kept after vetting and the price band, and rows carried for stores not read this run. */
  offers: number;
  carried: number;
  /** "host|market" → the last time the crawl read that store to the end (the 72-hour carry counts from it). */
  seen: Record<string, string>;
  /** "host|market" → the last time the crawl asked that store anything (the next run's order: longest ago first). */
  tried?: Record<string, string>;
}

export interface EbayPick {
  productId: number;
  name: string;
  image: string | null;
  cents: number;
  currency: string;
  url: string;
  title: string;
  marketCents: number | null;
}

// ── Model kits (data/public/kits/*.json) ─────────────────────────────────────

export interface Kit {
  /** The JAN (EAN-13) barcode, the one key every store shares. */
  jan: string;
  slug: string;
  name: string;
  /** "HG", "RG", "MG", "PG", "EG", "SD", "MGSD", "MGEX", "RE/100", "FM", or null. */
  grade: string | null;
  /** "1/144", "1/100", "1/60", or null. */
  scale: string | null;
  image: string | null;
  /** First day any store listed it (ISO date). */
  firstSeen: string;
}

