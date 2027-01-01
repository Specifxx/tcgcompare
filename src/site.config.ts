// The ONE site-specific configuration file. This site compares SEALED product for every trading card game with a
// real market on one site (owner, 2026-11-14): each game is a TCGplayer category (SITE.lines), and the catalogue is
// cut to the products people are buying (catalogFocus, lib/import/focus.ts). Names, colours, data sources and copy
// live here or in src/content/. Keep engine code free of game names.
//
// The name is one decision in one place: `name`, `shortName`, `wordmark` and `domain` below. Nothing else in the
// code spells the brand.
import type { GameLine, SiteConfig } from "@/lib/site-types";
import { STORES } from "@/content/stores";

// Every game here is a TCGplayer product line (TCGCSV category id). The order is TCGplayer's own best-seller order
// for Q3 2026 (seller.tcgplayer.com/blog/best-selling-trading-card-games-q3-2026) for the first ten; the rest have
// no published rank and follow in no claimed order. A game stays on the site only while the focus keeps products
// for it (MIN_GAME_PRODUCTS in lib/game-hubs.ts): no sales, no page.
const g = (
  id: string,
  tcgcsvCategoryId: number,
  name: string,
  short: string,
  slug: string,
  tcgplayerSlug: string,
  ebayQuery: string,
  color: string,
  blurb: string,
): GameLine => ({ id, tcgcsvCategoryId, name, short, slug, tcgplayerSlug, ebayQuery, color, blurb });

// How an Amazon title names each game (lib/import/amazon-match.ts): every word of one `any` phrase, no whole `not`
// phrase (accents folded, ß read as ss). The `not`s keep games that share a word apart: Pokémon Japan's titles say
// "Japanese" (and the store matcher refuses every foreign title, so it is never searched), Magic's FINAL FANTASY and
// Godzilla products are Magic's, Fusion World is not the older Dragon Ball Super game, the Shadowverse Vanguard
// collab is Shadowverse's, and Weiß Schwarz's hololive sets are Weiß Schwarz's.
// Games with a wordmark in public/games/<id>.webp: each from a Wikimedia Commons file marked public domain (Riftbound and the games after "rb" are our own plain text wordmarks: no public-domain logo exists, and Riot's terms bar third-party use of its logos without a written licence) (too simple
// for copyright; still its owner's trademark, shown only to name the game). The rest keep the plain icon. Sources in
// public/games/SOURCES.md.
const LOGOS = new Set(["mtg", "pkm", "pkj", "op", "ygo", "holo", "fw", "dbs", "nar", "ff", "rb", "lor", "gun", "ua", "dg", "swu", "fab", "ws", "cfv", "sor", "ga", "gz", "cp", "sve", "uvs", "ele", "cr", "pal", "wx", "bss", "ac"]);

const AMAZON: Record<string, GameLine["amazon"]> = {
  mtg: { any: ["magic the gathering", "mtg"] },
  pkm: { any: ["pokemon"], not: ["japanese"] },
  op: { any: ["one piece"] },
  ygo: { any: ["yu gi oh", "yugioh"] },
  rb: { any: ["riftbound"] },
  lor: { any: ["lorcana"] },
  gun: { any: ["gundam"] },
  pkj: { any: ["pokemon japanese"] },
  ua: { any: ["union arena"] },
  fw: { any: ["fusion world"] },
  dg: { any: ["digimon"] },
  swu: { any: ["star wars unlimited"] },
  fab: { any: ["flesh blood"] },
  ws: { any: ["weiss schwarz"] },
  cfv: { any: ["cardfight vanguard"], not: ["shadowverse"] },
  sor: { any: ["sorcery contested realm"] },
  ga: { any: ["grand archive"] },
  holo: { any: ["hololive official card game", "hololive ocg"], not: ["weiss schwarz"] },
  gz: { any: ["godzilla card game"], not: ["universus", "magic the gathering", "mtg"] },
  cp: { any: ["cyberpunk"] },
  ff: { any: ["final fantasy tcg", "final fantasy trading card game", "fftcg"], not: ["magic the gathering", "mtg"] },
  dbs: { any: ["dragon ball super"], not: ["fusion world"] },
  sve: { any: ["shadowverse"] },
  uvs: { any: ["universus"] },
  nar: { any: ["naruto"] },
  ele: { any: ["elestrals"] },
  cr: { any: ["cookierun", "cookie run"] },
  pal: { any: ["palworld"] },
  wx: { any: ["wixoss"] },
  bss: { any: ["battle spirits"] },
  ac: { any: ["alpha clash"] },
  hb: { any: ["hellbreak"] },
};

// Our own crawl (lib/import/crawl.ts): ONLY the games no sister site covers (lib/import/sisters.ts `lines`;
// tests/crawl.test.ts fails on an overlap). The words a store's collection handle or title uses for the game. A
// collection two games' words fit is read for neither. Naruto has no product yet and is left out.
const CRAWL: Record<string, GameLine["crawl"]> = {
  swu: { any: ["star wars unlimited", "swu"] },
  fab: { any: ["flesh and blood", "flesh blood", "fab tcg", "fab"] },
  ws: { any: ["weiss schwarz", "weis schwarz", "weiss"] },
  cfv: { any: ["cardfight vanguard", "vanguard", "cfv"], not: ["shadowverse"] },
  sor: { any: ["sorcery contested realm", "sorcery tcg", "sorcery"] },
  ga: { any: ["grand archive"] },
  holo: { any: ["hololive"], not: ["weiss"] },
  gz: { any: ["godzilla card game", "godzilla tcg"], not: ["magic", "mtg", "universus"] },
  ff: { any: ["final fantasy tcg", "final fantasy trading card", "fftcg", "fftcg"], not: ["magic", "mtg"] },
  dbs: { any: ["dragon ball super card game", "dragon ball super masters", "dbs masters", "dbscg", "dragon ball super"], not: ["fusion world", "fusion"] },
  sve: { any: ["shadowverse"] },
  uvs: { any: ["universus", "uvs"] },
  ele: { any: ["elestrals"] },
  cr: { any: ["cookierun", "cookie run", "braverse"] },
  pal: { any: ["palworld"] },
  wx: { any: ["wixoss"] },
  bss: { any: ["battle spirits"] },
  ac: { any: ["alpha clash"] },
  hb: { any: ["hellbreak"] },
};

// The sisters' games, for the stores of data/crawl/own-stores.json only (no sister reads those): the words a collection
// handle or title uses. Pokémon Japan is left out (a store's Japanese range is not told from its English one by name).
const OWN_CRAWL: Record<string, GameLine["ownCrawl"]> = {
  mtg: { any: ["magic the gathering", "magic gathering", "mtg"], not: ["final fantasy"] },
  pkm: { any: ["pokemon"], not: ["japanese", "japan", "jpn", "korean", "chinese"] },
  op: { any: ["one piece"] },
  ygo: { any: ["yu gi oh", "yugioh"] },
  rb: { any: ["riftbound"] },
  lor: { any: ["lorcana"] },
  // Words match whole words, so the plural is its own word ("model kit" never refused "Gundam Model Kits"). Gundam
  // Assemble is a tabletop game, and its paints and the figures are not cards.
  gun: { any: ["gundam"], not: ["gunpla", "model kit", "model kits", "kit", "kits", "plastic model", "high grade", "master grade", "real grade", "perfect grade", "assemble", "paints", "figures", "model", "models", "hg", "mg", "rg", "pg", "sd", "stand", "stands", "painted", "custom", "markers", "marker", "tools", "decals", "action base"] },
  ua: { any: ["union arena"] },
  fw: { any: ["fusion world"] },
  dg: { any: ["digimon"] },
  cp: { any: ["cyberpunk"] },
};

// How each game's players search (lib/game-seo.ts; owner 2026-11-18, Cardmarket's playbook: "metadata templated by game,
// in the community's language"). `codes` only where players type the set code itself (One Piece "op18", Gundam "gd06",
// Digimon "bt27", Fusion World "fb12", Union Arena "ue27bt", Vanguard "dz-bt17", Yu-Gi-Oh! "glvi"); our own Search
// Console shows OP and Gundam codes searched (seo/identifier-searches-baseline-2026-11-18.txt).
const SEO: Record<string, GameLine["seo"]> = {
  mtg: { name: "MTG" },
  pkm: { name: "Pokémon", terms: { "Elite Trainer Box": "ETB" } },
  pkj: { name: "Japanese Pokémon" },
  op: { name: "One Piece", codes: true },
  ygo: { name: "Yu-Gi-Oh!", codes: true },
  rb: { name: "Riftbound" },
  lor: { name: "Lorcana" },
  gun: { name: "Gundam", codes: true },
  ua: { name: "Union Arena", codes: true },
  fw: { name: "Fusion World", codes: true },
  dg: { name: "Digimon", codes: true },
  swu: { name: "Star Wars Unlimited" },
  fab: { name: "Flesh and Blood" },
  ws: { name: "Weiss Schwarz" },
  cfv: { name: "Vanguard", codes: true },
  sor: { name: "Sorcery TCG" },
  ga: { name: "Grand Archive" },
  holo: { name: "hololive OCG" },
  gz: { name: "Godzilla TCG" },
  cp: { name: "Cyberpunk TCG" },
  ff: { name: "Final Fantasy TCG" },
  dbs: { name: "Dragon Ball Super", codes: true },
  sve: { name: "Shadowverse Evolve", codes: true },
  uvs: { name: "UniVersus" },
  nar: { name: "Naruto TCG" },
  ele: { name: "Elestrals" },
  cr: { name: "CookieRun Braverse" },
  pal: { name: "Palworld TCG", codes: true },
  wx: { name: "WIXOSS" },
  bss: { name: "Battle Spirits Saga" },
  ac: { name: "Alpha Clash" },
};

// Sisters' games whose sister lists few stores (BandaiCompare: 318 store entries, about 190 kept products): read at
// the directory's other stores too, never at one the sister lists (DECISIONS.md 2026-11-18, "Gap crawl"). Gundam joined
// on 2026-11-23 (23 of 82 products with no store; Gundam Compare lists 321 shops, 293 US directory shops it does not).
const GAP_CRAWL = new Set(["ua", "fw", "dg", "gun"]);
// Boxes in a sealed booster box case (GameLine.boxesPerCase, 2026-12-29). Gundam: 12 for GD01, GD02, GD03, GD05, GD06 and GD07 in shops' own
// listings (Flip Side Gaming "[x12]", Pastimes "Sealed Case (12 Boxes)", Dave & Adam's "12-Box Case", Baruz Card "sealed case 12 booster box").
const BOXES_PER_CASE: Record<string, number> = { gun: 12 };
// Shops file Fusion World under a plain "Dragon Ball Super" collection, which DBS Masters' crawl words claim (the
// 20 Nov crawl refused 88 Fusion World listings there as another game). GameLine.alsoIn: taken only by the product's
// own TCGplayer id, only at a store Bandai Compare does not list.
const ALSO_IN: Record<string, string[]> = { fw: ["dbs"] };
// TCGplayer names every Godzilla set "Booster Set N: <name>", while its product names and shop titles say "Endless Wars
// Booster Box" (GameLine.numberedSets, DECISIONS.md 2026-11-27). The same for "Starter Deck 25: Rubeusdramon" (Digimon,
// Gundam, Fusion World, CookieRun, Battle Spirits): shops write "Rubeusdramon Starter Deck [ST-25]" (2026-11-28).
const SD = "Starter Deck";
const NUMBERED_SETS: Record<string, string[]> = { gz: ["Booster Set"], dg: [SD], gun: [SD], fw: [SD], cr: [SD, "Starter Deck Assortment"], bss: [SD] };
// TCGplayer puts a series name in front of every Elestrals set ("Divine Champions: Snowshade") and of UniVersus' main
// sets ("UniVersus: My Hero Academia: Girl Power"); product names and shop titles leave it out (GameLine.seriesSets,
// DECISIONS.md 2026-11-28).
const SERIES_SETS: Record<string, string[]> = { ele: ["Divine Champions"], uvs: ["UniVersus"] };

// How eBay sellers write a title (GameLine.titles, lib/import/ebay-title.ts, DECISIONS.md 2026-12-22): the names of a whole
// block of sets that stand beside a set's own name, and the short names of a product, spelled out.
const POKEMON_SERIES = ["Mega Evolution", "Mega Evolutions", "Scarlet & Violet", "Sword & Shield", "Sun & Moon"];
const TITLES: Record<string, GameLine["titles"]> = {
  pkm: {
    series: POKEMON_SERIES,
    short: { ETB: "Elite Trainer Box", PC: "Pokemon Center", PKC: "Pokemon Center", UPC: "Ultra Premium Collection", SPC: "Super Premium Collection", "30th Anniversary": "30th Celebration" },
    kinds: ["Pokemon Center"],
    optional: ["Tab", "Line"],
  },
  pkj: { series: POKEMON_SERIES, short: { "30th Anniversary": "30th Celebration" }, optional: ["High Class"] },
  op: { optional: ["Red", "Green", "Blue", "Purple", "Black", "Yellow"] },
  mtg: {
    short: { LOTR: "Lord of the Rings", TMNT: "Teenage Mutant Ninja Turtles", Spiderman: "Spider-Man", Regular: "Non-Foil", "Standard Edition": "Non-Foil" },
    // A Commander Kit (Costco's) is the deck with packs and more, a product of its own.
    kinds: ["Gift", "Omega", "Play Pack", "Game Edition", "Commander Kit|Commander Deck Kit|Commander Deluxe Kit|Deluxe Kit"],
    // The sale a Secret Lair came in, half of a set's name, the foil's finish: words TCGplayer writes and sellers leave out.
    optional: ["Marvel's", "Universes Beyond", "Tales of Middle-earth", "House of Horror", "The Last Airbender", "February", "Secretversary", "Summer", "Our Boss is on Vacation", "Chaos Vault", "Showcase", "Rainbow", "Hedgehog", "Squarepants"],
  },
  cp: { series: ["Welcome to Night City"] },
  // A tin's own pack ("2019 Gold Sarcophagus Tin Mega Pack") is a product beside the tin; sellers leave out which wave a tin was.
  ygo: {
    also: ["yugioh", "yu gi o", "yugi oh", "yuigoh", "yugui oh", "you gi oh", "ygo", "konami"],
    short: { SE: "Special Edition" },
    kinds: ["Mega Pack|Mega Booster Pack|Mega Tin Pack|Mega Tin Booster Pack"],
    optional: ["Wave"],
  },
  // The Gundam Assemble model set comes with the same deck under the same number ("ST03A").
  gun: { kinds: ["Assemble"] },
};

// Bandai sells these in Japanese and Chinese under the English names and codes: on 22 Dec the cheapest "Carrying on his Will" pack
// was Chinese and the cheapest "Clan Unity" deck Japanese, and only the photo said so (GameLine.ebayEnglish).
const EBAY_ENGLISH = new Set(["op", "gun", "fw", "dg", "ua"]);

const LINES: GameLine[] = [
  g("mtg", 1, "Magic: The Gathering", "Magic", "magic-the-gathering", "magic", "magic the gathering", "#b8742a", "Play Booster and Collector Booster boxes, bundles, Commander decks and Secret Lair-era sealed product."),
  g("pkm", 3, "Pokémon", "Pokémon", "pokemon", "pokemon", "pokemon", "#d9a514", "Booster boxes, Elite Trainer Boxes, booster bundles, tins and premium collections from every current set."),
  g("op", 68, "One Piece Card Game", "One Piece", "one-piece", "one-piece-card-game", "one piece card game", "#c2453c", "OP booster boxes, extra boosters, premium boosters and starter decks."),
  g("ygo", 2, "Yu-Gi-Oh!", "Yu-Gi-Oh!", "yugioh", "yugioh", "yugioh", "#7a5cc2", "Booster boxes, tins, structure decks and collector sets from the current Yu-Gi-Oh! TCG release schedule."),
  g("rb", 89, "Riftbound", "Riftbound", "riftbound", "all", "riftbound", "#2f8fb3", "The League of Legends trading card game: booster displays, champion decks and box sets."),
  g("lor", 71, "Disney Lorcana", "Lorcana", "disney-lorcana", "lorcana-tcg", "disney lorcana", "#6a57b8", "Booster boxes, Illumineer's Troves, starter decks and gift sets."),
  g("gun", 86, "Gundam Card Game", "Gundam", "gundam-card-game", "gundam-card-game", "gundam card game", "#3f6fb5", "Bandai's Gundam Card Game: booster boxes, sealed cases and starter decks."),
  g("pkj", 85, "Pokémon Japan", "Pokémon JP", "pokemon-japan", "pokemon-japan", "pokemon japanese", "#c9652b", "Japanese-language Pokémon booster boxes and special sets."),
  g("ua", 81, "Union Arena", "Union Arena", "union-arena", "union-arena", "union arena", "#c2557f", "Bandai's anime crossover card game: one booster box and starter deck per series."),
  g("fw", 80, "Dragon Ball Super Fusion World", "Fusion World", "dragon-ball-super-fusion-world", "dragon-ball-super-fusion-world", "dragon ball super fusion world", "#d07a2c", "FB booster boxes, FS starter decks and Manga Boosters."),
  g("dg", 63, "Digimon Card Game", "Digimon", "digimon-card-game", "digimon-card-game", "digimon card game", "#3d86c9", "BT and EX booster boxes, starter decks and premium sets."),
  g("swu", 79, "Star Wars: Unlimited", "Star Wars", "star-wars-unlimited", "star-wars-unlimited", "star wars unlimited", "#55606e", "Booster boxes, two-player starters and Spotlight decks."),
  g("fab", 62, "Flesh and Blood", "Flesh and Blood", "flesh-and-blood", "flesh-and-blood-tcg", "flesh and blood tcg", "#a8323a", "Booster boxes, Blitz decks and Armory decks."),
  g("ws", 20, "Weiß Schwarz", "Weiß Schwarz", "weiss-schwarz", "weiss-schwarz", "weiss schwarz", "#4a4f8f", "English booster boxes and trial decks, one anime series per set."),
  g("cfv", 16, "Cardfight!! Vanguard", "Vanguard", "cardfight-vanguard", "cardfight-vanguard", "cardfight vanguard", "#b33a5b", "Booster boxes, special series and start decks."),
  g("sor", 77, "Sorcery: Contested Realm", "Sorcery", "sorcery-contested-realm", "all", "sorcery contested realm", "#7d6a45", "Booster boxes and preconstructed decks."),
  g("ga", 74, "Grand Archive", "Grand Archive", "grand-archive", "grand-archive", "grand archive tcg", "#3e8f8a", "Booster boxes and starter decks."),
  g("holo", 87, "hololive OFFICIAL CARD GAME", "hololive", "hololive", "all", "hololive official card game", "#3ba3c9", "English booster boxes and start decks."),
  g("gz", 88, "Godzilla Card Game", "Godzilla", "godzilla-card-game", "all", "godzilla card game", "#4f7d55", "Booster boxes and starter decks."),
  g("cp", 92, "Cyberpunk TCG", "Cyberpunk", "cyberpunk-tcg", "cyberpunk-tcg", "cyberpunk tcg", "#c9b020", "Booster boxes and starter sets."),
  g("ff", 24, "Final Fantasy TCG", "Final Fantasy", "final-fantasy-tcg", "final-fantasy-tcg", "final fantasy tcg", "#5a78a8", "Opus booster boxes and starter sets."),
  g("dbs", 27, "Dragon Ball Super Masters", "DBS Masters", "dragon-ball-super-masters", "dragon-ball-super-ccg", "dragon ball super card game", "#c98a2c", "The original Dragon Ball Super Card Game: booster boxes and premium packs."),
  g("sve", 73, "Shadowverse: Evolve", "Shadowverse", "shadowverse-evolve", "all", "shadowverse evolve", "#5b6bb5", "Booster boxes and starter decks."),
  g("uvs", 25, "UniVersus", "UniVersus", "universus", "all", "universus ccg", "#8a5aa8", "Booster boxes and challenger decks."),
  g("nar", 93, "Naruto Card Game", "Naruto", "naruto-card-game", "all", "naruto card game", "#d1802a", "Booster boxes and starter decks."),
  g("ele", 83, "Elestrals", "Elestrals", "elestrals", "all", "elestrals", "#4f9a6b", "Booster boxes and starter decks."),
  g("cr", 90, "CookieRun: Braverse", "CookieRun", "cookierun-braverse", "all", "cookierun braverse", "#c9744a", "Booster boxes and starter decks."),
  g("pal", 91, "Palworld Card Game", "Palworld", "palworld", "all", "palworld card game", "#4a9fb0", "Booster boxes and starter decks."),
  g("wx", 67, "WIXOSS", "WIXOSS", "wixoss", "all", "wixoss", "#9a5a9a", "English booster boxes and starter decks."),
  g("bss", 72, "Battle Spirits Saga", "Battle Spirits", "battle-spirits-saga", "all", "battle spirits saga", "#b0553c", "Booster boxes and starter decks."),
  g("ac", 78, "Alpha Clash", "Alpha Clash", "alpha-clash", "all", "alpha clash tcg", "#5a8a4a", "Booster boxes and starter decks."),
  // Owner, 2027-01-01. Spin Master's horror game; its first set, Dawn of Terror, is out 22 January 2027. Its yearly sales are not known yet.
  g("hb", 95, "Hellbreak", "Hellbreak", "hellbreak", "all", "hellbreak tcg", "#8f2f2a", "Spin Master's horror card game: booster boxes, the Collector Set and the Jaws vs Dracula starter."),
].map((l) => ({ ...l, ...(LOGOS.has(l.id) ? { logo: `/games/${l.id}.webp` } : {}), ...(AMAZON[l.id] ? { amazon: AMAZON[l.id] } : {}), ...(CRAWL[l.id] ? { crawl: CRAWL[l.id] } : {}), ...(OWN_CRAWL[l.id] ? { ownCrawl: OWN_CRAWL[l.id] } : {}), ...(GAP_CRAWL.has(l.id) && OWN_CRAWL[l.id] ? { gapCrawl: true } : {}), ...(BOXES_PER_CASE[l.id] ? { boxesPerCase: BOXES_PER_CASE[l.id] } : {}), ...(ALSO_IN[l.id] ? { alsoIn: ALSO_IN[l.id] } : {}), ...(NUMBERED_SETS[l.id] ? { numberedSets: NUMBERED_SETS[l.id] } : {}), ...(SERIES_SETS[l.id] ? { seriesSets: SERIES_SETS[l.id] } : {}), ...(TITLES[l.id] ? { titles: TITLES[l.id] } : {}), ...(EBAY_ENGLISH.has(l.id) ? { ebayEnglish: true } : {}), ...(SEO[l.id] ? { seo: SEO[l.id] } : {}) }));

export const SITE: SiteConfig = {
  // The affiliate sub-id prefix (eBay customid, Impact subId1): `tcgprices-us-card_pinned-1234`.
  key: "tcgprices",
  name: "TCG Prices",
  shortName: "TCG Prices",
  wordmark: ["TCG", "PRICES"],
  game: "trading card game",
  gameShort: "TCG",
  domain: "tcgprices.app",
  apexHost: true,
  disclaimer: "Game names and logos are trademarks of their owners and are shown only to identify each game.",
  tagline: "Compare sealed prices for every trading card game",
  description:
    "Free sealed price comparison for every trading card game people buy: Pokémon, Magic, One Piece, Yu-Gi-Oh!, Lorcana, Riftbound, Star Wars: Unlimited, Flesh and Blood and more. Booster boxes, booster packs, cases, trainer boxes, bundles and decks across TCGplayer, eBay and card stores, updated twice a day.",
  keywords: [
    "tcg sealed prices",
    "sealed tcg products",
    "tcg price comparison",
    "booster box prices",
    "booster pack prices",
    "booster case prices",
    "booster bundle prices",
    "elite trainer box prices",
    "starter deck prices",
  ],
  adminEmails: [],
  supportEmail: "compareempire@gmail.com",
  // The Discord hub's invite for this site (lands in #sealed-sniper, the feed this site's prices drive), 2026-11-20.
  discordInvite: "https://discord.gg/s8YRcSgxRy",
  // The card page's game-room box alone (2026-12-01): s8YRcSgxRy is shared with the footer and the emails.
  discordInviteRoomBox: "https://discord.gg/4Yk724J47T",
  // No dealPlanetInvite: Deal Planet is folded into the hub (owner, 2026-12-08), so the footer box shows the hub alone.
  instagram: "https://www.instagram.com/riftcompare/",
  trustpilot: "https://www.trustpilot.com/review/tcgprices.app",
  ownerEmail: "compareempire@gmail.com",

  // Registered with RiftCompare's shared alert service (TCGEmpire sites.ts, key tcgprices), 2026-11-16.
  priceAlerts: true,
  storeSpotlight: true,
  // The phone bottom nav (components/BottomNav.tsx, DECISIONS.md 2026-11-18): "optin" = only a visitor who opens any page with ?bn=1 sees it;
  // "off" is the rollback (it ignores ?bn=1 too); "on" = everyone on a phone. Owner tries it on his own phone first.
  bottomNav: "on",
  ask: true,
  // Impact (account 7385758) ownership token for tcgprices.app's own property, 2026-11-17.
  impactSiteVerification: "e1a72ccd-92e2-422a-826a-2ddbaafad054",
  // Defaults only: every game has its own category, slug and eBay words (lines).
  tcgcsvCategoryId: 3,
  tcgplayerSlug: "all",
  lines: LINES,
  // The FALLBACK only: since 2027-01-01 the order follows buy clicks (lib/ad-games.ts). Popular games and Gundam (owner, 2026-12-31).
  adGames: ["pkm", "gun", "op", "mtg", "ygo", "rb"],
  ebay: {
    query: "",
    singlesCategoryId: "183454",
    sealedCategoryId: "183456",
    minPriceUsd: 10,
    // The owner gave this site FigureCompare's spare calls on the second account's keyset (2026-12-09; before that, from
    // 2026-11-14, no eBay API here). The daily cap is the repository variable TCGPRICES_EBAY_DAILY_CAP, set with the keys by the
    // owner's script (lib/import/ebay-budget.ts: 4,600 at most, WargameCompare's Monday run held for); this field is unused.
    dailyBudget: 0,
    runHourUtc: 16,
  },

  numberStyle: "code",
  sealedOnly: true,
  // What keeps a page (lib/import/focus.ts): a TCGplayer market price of US$5 or more and a set released in the last
  // 36 months (boxes, cases, trainer boxes, bundles, tins, collections, decks) or 18 months (loose packs and the
  // rest); or two of our sister sites' stores in one market with it in stock today, whatever its age.
  catalogFocus: {
    headlineTypes: ["Booster Box", "Case", "Elite Trainer Box", "Bundle", "Tin", "Collection", "Commander Deck", "Structure Deck", "Starter Deck", "Deck Display", "Deck", "Illumineer's Trove", "Special Edition"],
    headlineMaxAgeMonths: 36,
    otherMaxAgeMonths: 18,
    minCents: 500,
    minStores: 1,
    groupMaxAgeMonths: 60,
    // TCGplayer's catch-all groups, dated by the group, not by their products (lib/import/continuity.ts): Magic's
    // Secret Lair Drop Series, Secret Lair Series and Challenger Decks, Pokemon's Miscellaneous Cards & Products.
    evergreenGroups: [2576, 2632, 2203, 2374],
  },
  rarityOrder: [],
  chaseRarities: [],
  featureMinCents: 4000,

  theme: {
    brand: "#2457e0",
    brandLight: "#7da0ff",
    brandDark: "#1c42b0",
    accent: "#2457e0",
    pageDark: "#0b0c10",
    inkDark: ["#08090c", "#0f1116", "#151820", "#1d212b", "#2c3240", "#434a5c"],
    wordmarkGradient: "none",
    displayFont: "Plus Jakarta Sans",
    // Light by default since 2026-11-28 (owner: "it should look more like a store, similar to … TCG Player"); dark stays one tap away.
    defaultMode: "light",
    pageLight: "#f5f6f8",
  },
  halloween: { headline: "Spooky season pulls", blurb: "Find the cheapest booster boxes before the next drop." },
  christmas: { headline: "Gift a box", blurb: "booster boxes, trainer boxes and decks to gift, cheapest store first" },

  stores: STORES,
  // The dedicated sites go deeper on one game each (single cards, alerts, history); this one is every game's sealed.
  sisterSites: [
    { name: "DexCompare", url: "https://dexcompare.io", game: "Pokémon", anchor: "Pokémon sealed prices", search: "https://dexcompare.io/us/sealed?q={q}" },
    { name: "MTG Compare", url: "https://mtgcompare.app", game: "Magic", anchor: "Magic: The Gathering sealed prices", search: "https://mtgcompare.app/us/sealed?q={q}" },
    { name: "OP Compare", url: "https://opcompare.app", game: "One Piece", anchor: "One Piece card prices", search: "https://opcompare.app/browse?q={q}" },
    { name: "Rift Compare", url: "https://riftcompare.com", game: "Riftbound", anchor: "Riftbound card prices", search: "https://riftcompare.com/browse?q={q}" },
    { name: "Lorcana Compare", url: "https://lorcanacompare.com", game: "Disney Lorcana", anchor: "Disney Lorcana card prices", search: "https://lorcanacompare.com/cards?q={q}" },
    { name: "Gundam Compare", url: "https://gundamcompare.com", game: "Gundam", anchor: "Gundam Card Game prices", search: "https://gundamcompare.com/cards?q={q}" },
    { name: "YGO Compare", url: "https://ygocompare.com", game: "Yu-Gi-Oh!", anchor: "Yu-Gi-Oh! sealed prices", search: "https://ygocompare.com/sealed?q={q}" },
    { name: "Cyberpunk Compare", url: "https://cyberpunkcompare.com", game: "Cyberpunk TCG", anchor: "Cyberpunk TCG prices", search: "https://cyberpunkcompare.com/cards?q={q}" },
    { name: "WargameCompare", url: "https://wargamecompare.com", game: "Wargames", anchor: "Miniature wargame prices" },
  ],
  // BandaiCompare merged here (owner, 2026-11-26; DECISIONS.md): its three games are TCG Prices game hubs. YGO Compare was
  // merged too on 2026-12-09 and is its own site again since 2026-12-18 (owner): a sister once more, but every set it has in stock
  // stays read here (`wideSisters`), so no Yu-Gi-Oh! product page this site gained in the merge is culled.
  family: { id: "sealed", merged: ["bandai"], wideSisters: ["ygo"] },
  social: {},
};
