# Decisions

The engine's earlier history is YGO Compare's (`Specifxx/ygocompare`, DECISIONS.md) and BandaiCompare's.

## 2026-11-14: One sealed site for every card game

Owner: a consolidated sealed price site for every TCG with a real market ("any TCG with a market size of over $1M
USD"), like tcgcompare.com but more usable; TCGplayer commission is the main earner. Built on YGO Compare's sealed
engine with BandaiCompare's `SITE.lines`.

- **Name.** The owner first said tcgcompare.app. TCGCompare Ltd (UK) filed the trade mark "TCGCompare"
  (UK00004402394, 15 June 2026) and runs tcgcompare.com, so that name was dropped. The owner then proposed
  tcgprices.app: descriptive, no mark found (web search only, not a register search). The domain is NOT bought and its
  availability is unconfirmed; `SITE.domain` is one value to change.
- **Catalogue.** 31 TCGplayer categories through TCGCSV; sealed only; the focus rule in `lib/import/focus.ts`. First
  import: 3,691 products across 30 games.
- **Store rows without a second crawl.** The sister sites already publish their store offers; this site reads them
  by TCGplayer product id (`lib/import/sisters.ts`). Engine sisters key prices by that id; DexCompare and MTG Compare
  products map through TCGplayer's own photo URL (76,306 of 85,955 and 51,897 of 55,437 offers). First import: 1,167
  stores, store rows on 2,174 products. OP Compare and RiftCompare are not read yet (no TCGplayer id in their public
  data).
- **No eBay API.** The keysets are nearly spent (owner). eBay is a tagged search row, first on every product; "we
  obviously want to make eBay money" (owner).
- **Store vetting.** Owner: with more stores there must be "a system in place to remove scam sites or sites that seem
  suspicious", naming a myshopify.com shop. `lib/import/vet.ts`: blocklist, no own domain, shelf priced under 70% of
  market; one price under half of market is dropped (was a quarter). On the first data the median real store sits at
  1.13 to 1.42 times market in every region, so 0.7 refuses nobody honest: 2 of 1,063 priced stores fail it, and 11
  trade from a free platform address.
- **Twice a day.** Owner: no eBay quota to wait for, so update more often. The build cap is one per 12 hours, so the
  import runs at 21:37 and 09:47 UTC.
- **Removed from the copy.** The forum, creators, Gunpla kits, the Yu-Gi-Oh! guides and the retired-card redirects:
  none belongs to a new all-games site, and an empty forum is a thin page.
- **Ops monitor schedule off** until the domain serves the site.
- **Review gate.** 31 January 2027: under 50 visitors a day or nothing earned, freeze it.

## 2026-11-14: The 2050 layer, dark by default, and the site's own mark

Owner: "make the site as aesthetic as possible, with scrolling animations and everything super duper cool - like what
you'd expect of a year 2050 website". The minimal layout stays exactly as it was (same blocks, same order, no product in
the hero); the look on top of it changes (`globals.css`, "The 2050 layer"):

- Dark is the default (`SITE.theme.defaultMode`), a deeper ground, three lights (cyan, electric blue, violet) as a fixed
  sky, and a floor of lines running to the horizon under the hero.
- Motion: the headline's sheen, a ring of light around the search, every game drifting past in one line
  (`GameMarquee.tsx`), cards that arrive as they scroll in, the hero sinking back as the page moves on, a progress
  line along the top, price rows arriving one after another, and cross-fades between pages (`@view-transition`).
- One script, `components/Neo.tsx` (20 lines): it tells a tile where the pointer is so its spotlight can follow.
- Rules kept: CSS only otherwise; nothing shifts layout; anything hidden until scrolled sits inside
  `@supports (animation-timeline: view())`, so a crawler or an older browser gets the finished page; all of it is off
  under `prefers-reduced-motion`; the loud button stays at 5.3:1 or better.
- The icon, favicon and share image are this site's own (a box drawn in the three lights); they were YGO Compare's.
- Tested against a production build: 342 page loads across every page type on desktop and phone, all 200, one h1 each,
  no script error, no sideways scroll.

## 2026-11-14: OP Compare's stores join, from its snapshot branch

OP Compare keeps no public data on `main`: its `snapshot` branch is the only copy, and its sealed product id is
TCGplayer's product id. `sisters.ts` gained a third kind, "snapshot": `sealed.json.gz` names the sealed ids, each id's
offers are read from `o/<id / 1024>.json.gz`, and only `store:` rows with no condition, a price, the market's own
currency and an `updatedAt` inside 72 hours are taken (a card of the same range is never read). The store list is
`src/lib/stores.ts` on OP Compare's `main`, checked out beside it. On the 14 November snapshot: 5,258 store rows on
187 One Piece products from 291 stores. Riftbound still waits: Rift Compare's public data carries no TCGplayer id.

## 2026-11-14: The product page's prices in markup and prose are one market's, never eBay

The Product JSON-LD counted every in-stock US-dollar offer, eBay's reused listings included (69 products had an eBay
`lowPrice`), and the "Is it worth it?" sentence named the first in-stock offer, which is ordered by raw cents across
currencies (a pound price called the cheapest on 626 products, eBay on 104). Both now go through
`src/lib/product-page.ts`: the AggregateOffer leaves out eBay and Amazon (`jsonLdOffers`), and the sentence names the
US market's cheapest in-stock store or TCGplayer price in dollars (`usCheapestQuoted`), said as "US price", and is left
out when there is none. The eBay search now adds the game's words unless the name holds the whole phrase as words
(`ebayQueryFor`): "Starter" no longer stands for "Star Wars Unlimited", and the Japanese Pokemon line keeps "japanese".
`tests/product-page.test.ts`.

## 2026-11-14: A search page, and the pages the YGO / Bandai copy left behind

- **`/search?q=`** is where Enter goes when no suggestion is picked; it went to `/cards?q=`, a 404 here (YGO Compare
  301'd `/cards` to `/sealed`, which ignores the words). The page is one static, noindex shell like `/cart`: the browser
  reads `q` (`SearchResults.tsx`, `useSearchParams` under Suspense) and asks `/api/search` for 60 hits, already
  CDN-cached per lower-cased query, so a search costs no page render and no new function. Never in the sitemap.
- **`/games/:slug/:type`** has its own CDN rule: `/games/:slug` matches one segment only, so the type hubs were
  rendered fresh on every visit. `tests/vercel-cost.test.ts` lists it.
- **`/sets`** leaves out a game with no sets (Naruto today), whose heading linked a 404 game hub.
- **The cart's `utm_source`** is `SITE.domain`; it said `ygocompare.com`.
- **`/games` and home descriptions** name the games with product today, biggest first, and stay generic about product
  types (`lib/site-copy.ts`): `SITE.game` is one phrase here, so "compares: trading card game." read wrongly.

## 2026-11-14: A page that existed never 404s, and a sister that is down does not empty its stores

`lib/import/continuity.ts`, called by `scripts/import-all.ts`; pinned by `tests/continuity.test.ts`.

- **Culled for any reason.** culled.json used to be built only from the products TCGCSV returned today, so a product
  whose group was no longer read (the 60-month `groupMaxAgeMonths` window) simply vanished and its page 404'd. It is
  now built from the previous catalogue: every product that had a page and has none today, whatever the reason (the
  focus, the group's age, TCGCSV no longer listing it), with its set found in today's sets or the previous catalogue's.
  On 14 November's data, 609 live products (Secret Lair Drop Series, Pokemon Miscellaneous, Challenger Decks…) sat in
  groups TCGCSV dates 2021-11-19, which would have fallen out of the window on 19 November.
- **Groups that still hold pages are read whatever their age.** The safest rule is data-driven: any group the previous
  catalogue still has a product in is read, so a page is only ever lost through the focus, never through a date. The
  catch-all groups (`SITE.catalogFocus.evergreenGroups`: 2576, 2632, 2203, 2374) are read always, even while empty,
  because their publishedOn is the group's, not their products'. A group with no page left and no catch-all status
  still ages out, which keeps the daily request count bounded.
- **culled.json entries carry the game.** An entry is now `{ set, line }`; the old string form (set slug only) is still
  read, and gains its line when the import knows the set. A culled product whose set has no page goes to its game's hub
  (`/games/<slug>`), then to the set's hub as before. Battle Academy 2024 went to /sealed; it now goes to Pokemon.
- **A sister that is down** (missing checkout, unreadable, stale): the previous import's rows of its stores are carried
  for at most 72 hours after its data was last fresh (the same 72 hours a live sister row is held to), only where no
  live sister has that store on that product, and only under a key the previous store directory gave the same shop.
  They pass the same vetting and price band as live rows. Past 72 hours nothing is carried, but a product the last
  import kept is never culled only because a store it had rows from is down with its sister: it is held. Each sister's
  meta.json entry now lists its store keys (`stores`); a down one keeps `at` (its last fresh data) and says how many rows
  were `carried` and products `held`. The hold has no end date on purpose: a sister down for days is an ops problem,
  not a reason to 301 hundreds of pages and bring them back the day it returns.

## 2026-11-14: Rift Compare's stores join, and every sealed sister's stores are judged one by one

- **Per-store freshness.** The 72-hour rule was checked only on a sealed sister's (DexCompare, MTG Compare) export
  time, so a shop the sister had not managed to read for days still came through as in stock and counted toward the
  focus rule and the vetting medians. Their own sites show such a row as "unknown"; now `readSealed` skips any offer
  whose store's `meta.json` `seen` time (the export time when a store has none) is over 72 hours old, as the snapshot
  reader already did per row. On the 14 November data: MTG Compare loses 194 rows (124 in stock) from 6 stores,
  DexCompare 103 (32 in stock) from 7.
- **Rift Compare (Riftbound), a fourth kind "rift".** Its public data is on `main`: `data/public/sealed-listings.json`
  groups every store row under its own sealed classifier's `groupKey` (set|type), and each group's `retailer:
  "tcgplayer"` row links `tcgplayer.com/product/<id>`. That id prices the group's store rows only when the group names
  one id and no other group names it; the join is Rift Compare's own matching, never a title of ours. eBay (`ebay`,
  `ebay_<market>`), TCGplayer, Amazon and Cardmarket rows are left behind. Freshness is per store and market, from
  `meta.seen.SealedListing["<retailer>|<country>"]`: a pair with no stamp or one over 72 hours old is skipped (one AU
  shop, last read 27 October, was still published as in stock). The row carries its store (key, name, url host,
  country), so no store list is read. The workflows check out only those two files (never `data/public/listings/`,
  about 84 MB). On the 13 November export: 2,677 store rows (1,093 in stock) on 71 products, 66 of them in this
  catalogue (2,667 rows), from 223 store-market pairs. A Riftbound group with no TCGplayer row (163 of them, such as
  `REC|Booster Box`) gets nothing until Rift Compare publishes one.

## 2026-11-14: The 2050 layer's light theme and reduced motion, fixed

- The hero's coloured word kept the dark theme's lights in the light theme, where the cyan read 1.98:1 on the near-white
  page. The light theme draws it with the same three lights a shade deeper (sky-700, indigo-700, violet-600): every point
  of the sweep 5.2:1 or better on `--bg` and `--surface` (`tests/contrast.test.ts` samples the gradient).
- `@view-transition` now sits inside `prefers-reduced-motion: no-preference`: the page cross-fade is motion too.
- The marquee's chips carry their own space (`margin-right`) instead of the track's flex gap, so the -50% loop is exactly
  one copy and no longer jumps 5px at each wrap.
- Under reduced motion the row stands still, so it becomes a sideways scroller with no edge fade, and the hidden second
  copy is not drawn: every game reachable by touch and mouse, each once. `tests/minimal-look.test.ts` pins all three.

## 2026-11-14: The Amazon matcher reads one game at a time

The Amazon pipeline came from YGO Compare unchanged, with a matcher built for one game. Run over the real catalogue
with simulated Amazon titles ("<game> <set> <product>"), it matched 1,408 of the 2,182 products it would search and
accepted 11 titles as another searched product, 4 of them in another game ("Union Arena SOLO LEVELING - Booster Box
(First Edition)" as Lorcana's The First Chapter box, a Pokémon Classic Collection pack as Digimon's, six One Piece
Double Pack Sets as the plain booster pack). `lib/import/amazon-match.ts` now holds an Amazon title to more than the
store matcher:

- The title must name the product's game and no other. Each line in `site.config.ts` carries its `amazon` words
  (`any` phrases, `not` phrases for games that share a word: Magic's FINAL FANTASY products, Fusion World against the
  older Dragon Ball Super game, the Shadowverse Vanguard collab, Weiß Schwarz's hololive sets).
- It is read against that game's products only, with the "ME06: " release code taken off set names
  (`IndexOptions.stripSetCodes`, off for the store import; the code still counts as a code of the set). A third of set
  names carry one, and no title spells it.
- A title naming a kind the product's name lacks (Double Pack, release event, Welcome, sleeved, blister, empty box,
  mystery, repack…) is refused, and those products are out before `matchSealed` chooses.
- Pokémon Japan is not searched: its titles say Japanese and the store matcher refuses every foreign title, so a
  search could only ever spend budget. An English title never reaches a Japanese product, nor the reverse.
- Searches say the game's name and the set without its code, not "trading card game".

Same simulation after: 1,930 of 1,938 searched products match themselves, none matches another product. Still open:
the page's Amazon search link and `amazonCarries` (US file and a one-game type list), and the credentials, which the
owner has not set.

## 2026-11-14: Our own crawl, for the 18 games no sister covers

19 of the 30 games with pages had no store row at all: 853 products, 23% of the catalogue, because no sister site
prices them (Riftbound has since come from Rift Compare). The owner asked for many more stores, with scam vetting.
Every one of the 1,163 stores in `data/public/stores.json` is already read by some sister for another game, so this
site now reads those same stores for the uncovered games itself (Star Wars: Unlimited, Flesh and Blood, Weiß Schwarz,
Vanguard, Sorcery, Grand Archive, hololive, Godzilla, Final Fantasy, DBS Masters, Shadowverse, UniVersus, Elestrals,
CookieRun, Palworld, WIXOSS, Battle Spirits, Alpha Clash; Naruto has no product yet and is left out).

- **The key is the TCGplayer id in the listing, never the title.** `matchSealed` measured against the sisters' own
  id-matched titles was wrong about 3% of the time (Collector's Booster Display read as the Set Booster Display), too
  many to be a primary key. TCGplayer-synced shops carry TCGplayer's id in the listing: in the handle it agreed with
  the sisters' truth 99.1% of the time, in the copied photo filename 98.6%. So a listing is taken only when exactly one
  catalogue id appears across handle, SKUs and photos and nothing contradicts it: another catalogue id or TCGplayer
  photo id, another game, a different product type in the title (a shifted handle: the pack's title on the box's id),
  a foreign, unfit or multiple listing, or the one-game matcher naming another product. The matcher only refuses.
  SKUs count only when the whole SKU is the id (optionally `TCG-` before, a condition after): a store's own codes and
  barcodes are not ids.
- **A probe first, weekly.** The stores' collection handles in the sister lists are all for the sisters' games, so
  `crawl-probe.yml` reads each store's `/collections.json` once a week and keeps at most four collections per game whose
  name fits that game's words and no other's. The import never reads a store the probe has not listed.
- **A stricter client than the sisters'.** `http.ts` retries 429s and sends a browser User-Agent; the crawl's own
  `polite-http.ts` does neither: robots.txt first (with `*` and `$`), our own User-Agent and `From`, a second between
  requests, two stores at a time, and a 401/403/429 or challenge stops the store for the run. The dormant store pass in
  `import-all.ts` (8 workers, retries, no robots check, one index for all games) is not reused.
- **Network apart from matching.** The crawl is its own workflow step before the import (never fatal; 45 minutes and
  6,000 requests at most, stores least recently read first) and writes only listings with the ids they carry
  (`data/crawl/listings.json`, git-ignored). The import decides with the whole catalogue, so the "no other game's id"
  rule sees every game, and its offers meet the same vetting, offer floor and 4x band as a sister's. A store not read
  in a run keeps its rows 72 hours after its last good read, the sisters' freshness rule.

The yield cannot be known from local data (0.8 to 4% of listings carry an id on Magic and Pokémon stores); the first
probe and `meta.json` `crawl.refused` will tell. Until the probe has run, `data/crawl/stores.json` is empty and the
crawl is a no-op.


## 2026-11-14: the crawl, tightened after review

- **A shop is its host.** A store listed in two markets (danireon, hobbiesville, themythicstore, npcollectibles,
  chonkycollectibles) was two sessions run side by side: two robots.txt reads and two requests in flight. The crawl and
  the probe now group by host: one session, one robots.txt, one queue a second apart, the markets read in turn; the cap
  is the per-store cap times the shop's markets, counted in that one session. The probe asks such a shop once.
- **A stopped store keeps what it finished.** A cap, budget or deadline stop used to throw every page away, and the
  store, never read to the end, went first again next run. Collections read to the end are now kept (`partial`); the
  store's other rows are carried under the 72-hour rule; the order is "least recently tried" (`crawl.tried`), not
  "least recently read". The probe keeps at most eight collections a store in all, so a full read (8 × 4 pages,
  robots.txt, the currency) fits the 40-request cap.
- **A failed page is not an empty one.** A 5xx, timeout or unreadable JSON on a collection page made the store "read"
  with that collection's rows missing, so one flaky run removed them at once. Now it is `errors` (not ok): the store is
  not marked seen, finished collections are taken and the rest carried. A 404 or a robots-disallowed path is still an
  honest nothing.
- **Raw store titles need more refusals than sister data.** Opened, open box, pre-owned, resealed, empty, break spots,
  repacks and missing packs are unfit; "(6 Boxes)", "Display of 6" and "Half" are another quantity unless the product's
  own name says so; a lone variant naming another kind of product ("Booster Pack" on a box id) or a quantity ("x6") is
  refused. A pack count ("(24 packs)") is NOT refused: most real box listings state theirs and the catalogue claims none.
- **A number is not proof by itself.** A handle or SKU id with no TCGplayer photo of it now needs the matcher to land
  on that product or the title to name its set (else `unconfirmed`): shops number their own SKUs with 5–6 digits. And any
  second TCGplayer-shaped id in a handle or SKU, in the catalogue or not, refuses the listing (`id-conflict`), as a
  second photo id already did. A store whose own numeric SKUs sit beside a TCGplayer handle id loses those listings:
  a missing price over a wrong one.

## 2026-11-14: The price rows' cart button says "Add to cart"

The owner, opening the price rows: "there needs to be an add to cart button ... right now, it just sends it to the site". The
cart button was already on every store row, but as a bare grey cart icon on a computer (lost on the tinted best-price row) and
as small coloured text on a phone, so it read as decoration. `CartAddButton` now carries its words by default ("Add to cart",
"In cart" once added; "Add" beside the icon below 640px where a row has no room), with a firmer neutral border, and the phone's
text button (`inline`) is drawn as a bordered button (`cart.css`). Neutral, never a new colour: the buy button stays the one
filled action and the calm three-colour rule holds. Nothing else moved: which rows can be added (open store rows, eBay and
Amazon with a live price; never a marketplace or a search row), the line's buy link and its affiliate tag, the row order, the
buy button and every placement are unchanged. A caller can still ask for the bare icon (`label={false}`).

## 2026-11-14: Go-live on tcgprices.app

The owner bought tcgprices.app on Vercel (team Specifix's projects, auto-renew off) and it was added to the `tcgprices`
project as the production domain, apex only: no redirect to www, because `SITE.domain` and every canonical are the apex.
Vercel Web Analytics is on (the plan's included tier). The ops monitor's three-hourly schedule is turned on with it.

## 2026-11-14: No eBay price anywhere, eBay is never the cheapest

A product page showed an "eBay AU" row marked BEST PRICE at A$639.95 (Magnificent Maestros display) and the "Cheapest
in Australia" box named eBay. The import was reusing a sister site's own eBay listing as an offer (and would have used
our own eBay state), so 2,646 eBay prices sat on 450 products and the homepage held 12 eBay picks. That breaks two rules
at once: this site has no eBay prices (eBay is the first pinned row, a tagged search, no price claimed), and eBay or
Amazon is never "the cheapest" on any Compare site.

- The import adds no eBay offer at all; `ebay-picks.json` is written empty and never read.
- Read side, so the published data is clean before the next import: `decodeEntry` and `summaryOf` drop eBay offers,
  `summarize` leaves eBay and Amazon out of each market's cheapest and the store counts.
- `priceRows().cheapest` skips eBay and Amazon (`neverCheapest`), and a paid alternative is never cheaper than it.
- The ops monitor's "No eBay prices" check (`src/lib/no-ebay-prices.ts`) is red when an eBay offer or pick reaches
  `data/public`; `tests/no-ebay-prices.test.ts` pins every layer.

## 2026-11-14: No row is highlighted as the cheapest; eBay and TCGplayer always pinned; ad banners under the hero

Owner: "don't highlight the cheapest price. Also here tcgplayer is the best price - we shouldnt make it any different",
"even for listings without ebay price - we should include an ebay price row at the top anyway saying check on ebay. Same
for tcgplayer", "Need some ad banners for amazon / tcgplayer / ebay … directly under the hero if possible". His
screenshot: a quick view in AU tinting Collectible Madness at A$239 as BEST PRICE with "Buy now" while TCGplayer was
US$99.

- `PriceTable` has no best tint, no "Best price" badge, no "Buy now" and no "+% vs cheapest": rows are sorted by price
  and every row looks alike (TCGplayer keeps its blue button). The phone top-buy block and sticky bar, which named one
  store "Cheapest", are gone from the product page.
- eBay's pinned row is always there (a tagged search when there is no eBay price, which on this site is always), and
  TCGplayer's too: a "Check TCGplayer" row linking the product's TCGplayer page when there is no TCGplayer price in the
  market. The quick view gets both (`/api/quick` returns `ebayQuery` and `tcgUrl`).
- `AdBanners`: three calm text banners (eBay, TCGplayer, Amazon where its store has our tag), labelled Ad, directly
  under the hero or page header on home, game, set, sealed and product pages, tagged `<page>-banner-<source>`. Browser
  only with its height reserved (h-14), so the server HTML still carries no ad and nothing shifts.

## 2026-11-14: Real game logos and real fantasy art, public domain only

Owner: "I think we can use real game logos here" (the hero's game tiles) and "tcgprices animation can use real images e.g.
dragons or fantasy, or swordmans … rather than just have a geometric thing".

- Only files Wikimedia Commons marks public domain or CC0 are used (`scripts/commons-fetch.mjs`, run by
  `commons-fetch.yml` on a `[commons-fetch]` push, wrote candidates for review; none is served from there). Card art,
  key art and anything non-free are never used.
- Logos: ten games have a wordmark that is public domain on Commons (too simple for copyright; still a trademark, shown
  only to name the game): `GameLine.logo`, `public/games/<id>.webp`, sources in `public/games/SOURCES.md`. Drawn as the
  background of a fixed-size light plate (never an `<img>`, so the hero still has no photo and nothing shifts) on the
  hero's game tiles, the game list and each game hub. Games without one keep the icon; "All games" keeps its icon.
  `SITE.disclaimer` names the marks as their owners'.
- Art: three public-domain paintings (Hendrich's Sigurd and Fafnir, Uccello's Saint George and the Dragon, Arbo's
  Valkyrie; `public/art/SOURCES.md`) fade into one another behind the hero words, dimmed, edge-masked, slow drift, 800 px
  files on phones, still under reduced motion. CSS backgrounds of a box already there, so no layout shift.

## 2026-11-15: Our own store list, cart in the quick views, single pack prices (owner)

Owner: "this site's going to contain the most stores out of all of our sites", and Reddit users on the Star Wars
Unlimited post asked for single pack prices.

- `data/crawl/own-stores.json` (`scripts/own-stores-merge.py` merges researched candidates into it) lists Shopify
  shops no sister lists. The weekly probe reads them in their own pass for EVERY game (`GameLine.ownCrawl` holds the words
  for the sisters' games; the entries carry `own: true`), the twice-daily crawl reads the collections it found, and a
  listing is still taken only by the TCGplayer product id it carries. A shop a sister lists is skipped by the probe and
  guarded in the import (`mergeOwnCrawl`): its rows would double. A candidate with no TCG collection simply gets no
  entry. Same politeness rules as before; the crawl budget is 12,000 requests and 90 minutes a run, stores tried longest
  ago first, so what one run cannot reach the next does. Candidates come from research (never a paid API); vetting
  (`vet.ts`) judges them like any store.
- `PriceTable` rows in the quick view (`compact`) and the set page's quick buy carry the labelled "Add to cart" button
  too, as on the sister sites.
- A booster box's single pack (`lib/packs.ts`, same set and same edition by name only; a promo pack pairs with nothing)
  shows beside the box on the set page's quick buy and under the price on the box's page. The focus keeps a kept box's
  pack when TCGplayer prices it or a store lists it. No pack count is claimed.

## 2026-11-15: Own-store lists by research batch (own-stores-<region>.json)

Owner: "the most stores of any site". `scripts/crawl-probe.ts` now reads `data/crawl/own-stores.json` and every
`data/crawl/own-stores-<name>.json`, so parallel research batches add their own file instead of editing one list; the
same host and market (or key) in two files is read once, the first file wins. First batch: 24 AU and 60 EU Shopify
shops (`docs/store-research/2026-11-15-au-eu.md`), each answering `/meta.json` in its market's currency. The weekly
probe still decides which of their collections are read, and vetting still judges each store on every import.

First measured result of the own store list (2026-11-15 import): 187 candidate shops listed, 92 held a game's collections,
the crawl read 928 of 941 stores (6,372 requests), took 1,790 of 183,120 listings (was 1,428), and the store directory went
from 1,167 to 1,186 stores. Most shops carry no TCGplayer product id in their handle, SKU or photo, so the id-only rule
refuses their listings (`no-id`); a shop is counted only once one of its listings is taken. Taking those listings by title
for the own list would raise the count a lot but breaks "never take a crawl listing by its title": the owner's call.

## 2026-11-15: Own-list shops may be taken by title, strictly (owner chose "Yes, with strict guards")

The id-only rule left 165 of 187 new shops with nothing taken. For the shops of `data/crawl/own-stores.json` ONLY
(`CrawlStoreRun.own`), a listing that carries no TCGplayer-shaped id at all is taken by `pickByTitle`
(`lib/import/crawl.ts`): in stock; none of pickId's refusals (opened, resealed, foreign, break, repack, quantity); the
one-game matcher lands on exactly one product across the listing's games; the title names a product type and it is the
product's own; one box is one box (`isMulti`); and the price is 60-160% of the product's TCGplayer market price, so a
product with no market price is never taken. Sister shops and every shop with an id keep the id-only rule.
`meta.json` `crawl.titled` counts the listings taken this way. If it ever shows a wrong match, tighten the band or end
the exception here; never loosen it.

## 2026-11-15: Guides are data studies, written once and kept true by tokens (owner: "unique, insightful, real search terms")

The blog was empty. A guide here answers one question only this site's data can answer, and its numbers are tokens
(`{{study:boxes}}`, `{{study:beat}}`, `{{fact:KEY}}`, `lib/game-study.ts`, `lib/post-render.ts`) over the committed files, so
it is true after every daily import without an edit. First two: how much a booster box costs per game (TCGplayer US
market price, released sets, median, 5+ boxes a game) and how often a US store undercuts TCGplayer per game (30+
products; item price only, USD against USD). Rules: never a per-pack figure (pack counts are not verified), never a
claim a table cannot back, never repeat `/price-report` (the all-games figure; the guide is the per-game cut and links
to it). Titles, descriptions and keywords hold no token (only the body and FAQ answers are rendered).
Search evidence: tcgprices.app had no Search Console impressions on 15 Nov, so the topics come from the sister sites' real
queries ("how many packs in a booster box", "cheapest booster box", "where to buy sealed"); a topic is not written
without one. `tests/guides-data.test.ts` pins that no token reaches a reader.

## 2026-11-16: The logo is a fanned stack of three cards

Owner chose it from six drawn options (the isometric box it replaces looked like every other price site's cube): the card stack
with a diagonal shine and an inner frame, no symbol on it (the arrow variant was rejected). `public/icon.svg` and
`src/app/icon.svg` are the same file (a dark rounded tile, so the tab icon reads on a light browser); `apple-icon.png`,
`favicon.ico` and the logo tile in both share images were redrawn from it. Never put an arrow or a price symbol on the mark.

## 2026-11-16: Black Friday and Cyber Monday pages as deal cards, grouped by game

The two pages were one long table per section. They are now a hero (both real dates with "in N days", counted in the browser
so a CDN-held page is never a day out; four real figures: US deals today, biggest saving, games with deals, stores), a
jump-chip row, "Biggest savings under TCGplayer" (the top six by saving), one section per game ordered by that game's best
deal value, then each other market's store deals. Every deal is a card (`DealCards.tsx`): photo, game, name, the store's price
large, TCGplayer's market (or the middle of the market's stores) beside it, the saving badge, "View deal" and a labelled
"Add to cart" (full words even on phones: the card has room). Rules kept: stores only (never eBay or Amazon), no "was" price,
no deadline or urgency copy (the day counts are the event's own date, not a sale end), no pop-up. The one new claim, "market
down N% in 30 days", appears only when the product's own 30-day change from our price history is -5% or worse.
URLs, titles, descriptions, h1 and the FAQ are unchanged. Port to the sister sites by hand (same pure helpers `groupBy`,
`daysUntil`, `daysLabel` in `lib/black-friday.ts`, tested).
## 2026-11-16: The deal agent starts as a deterministic judge on a flag, with its own store-price history (owner: "an AI deal agent for wishlists")

The idea: a visitor lists what they want and is told when a price is genuinely low, with reasons, never a store's own "was"
price. Prototype only, behind `NEXT_PUBLIC_DEAL_AGENT=1` (off: `/deal-agent` and `/deal-signals.json` are 404s, nothing links
to them, no spend).

- **The verdict is code, not a model** (`lib/deal-agent.ts`). Every reason it gives is a number we hold. A model may later word
  the reasons or draft a message; it never decides a verdict, and no model call exists in this change (US$0). Any later call goes
  through the AI pilot's US$5 ceiling (`AI_PILOT_MAX_USD`) and never raises it without the owner and a logged receipt.
- **We had no store-price history.** `data/history` is TCGplayer's reference price only, so "is this store's price its lowest?"
  could not be answered. The import now also records the cheapest in-stock STORE price per product and market
  (`data/store-lows/<setId>.json`, change-only points, 0 = out of stock; never eBay, Amazon, TCGplayer or a pre-order; never
  converted). Verdicts need 14 days of it; until then the best verdict is "good" and the page says how few days it has.
- **The rule was fitted on real history, not guessed.** `scripts/deal-agent-backtest.ts` on 55 days of RiftCompare's sealed
  history (350 series, 7,717 judged days): a price at its 60-day low and 8%+ under its median was followed by a lower price
  within 14 days 42% of the time (the same as any day, 42.6%). Split by a feature: a first-day dip 57% against 38% when it had
  held a day, a shallow dip 56% against 34% at 15%+. So "genuinely low" needs the 60-day low, 15%+ under the median and a
  second day: 29.6% later lower (16.5% by 10% or more), against 47.1% for the naive "dropped since yesterday" rule, and 33% /
  27% in the earlier and later half of the run. The rule was tuned on the same run, so the split is a sanity check, not proof;
  rerun it on this site's own data when it has 29 days (about 14 December).
- Guards: one store is no verdict; under 40% of the stores' median (3+ stores), under half of TCGplayer, or under 60% of its own
  usual price is "can't tell", never a deal (a wrong listing is likelier).
- Not done: a button on product pages, emails, any link to Bargle (its CLAUDE.md says never link it from the Compare sites; the
  owner decides if that changes).
## 2026-11-16: Open price data (/data): a stores-only CSV, the Sealed Price Index and an embeddable widget

Owner go ("make TCG Prices the flagship", 11-16): a free, dated, credited dataset, built to earn links and press. Pieces:
`/data` (the page, with `Dataset` JSON-LD), `/data/sealed-prices.csv`, `/data/price-index.json` and `/embed/price-index/<game|all>`
(`lib/open-data.ts`, `lib/open-embed.ts`, `scripts/open-index.ts`, `tests/open-data.test.ts`). All static files built with the
deploy (no function, no new cache); licence CC BY 4.0 with a visible credit link.
- **Stores only.** One row per sealed product and market: the cheapest in-stock, non-pre-order STORE price, in the store's own
  currency, plus how many stores have it. No TCGplayer, eBay or Amazon price or photo (their terms are theirs; the older
  `/prices.json` does count TCGplayer and now says so), no store name or link (the file must not become a map of the stores),
  no Fetch TCG feed content. TCGplayer's product id is the join key. The page's one TCGplayer figure is the existing derived
  "stores undercut market" stat (`storesVsTcgplayer`).
- **The index is chained, never back-filled.** `refresh-prices.yml` runs `scripts/open-index.ts` before the data commit
  (continue-on-error): it writes the day's US basket to `data/open/baskets/` (last 8 kept) and chains `data/open/index.json`:
  level = yesterday's level × the median ratio over products priced on both days, 100 on 2026-11-16, equal weight, so a new
  product does not move it. Fewer than 8 common products keeps the level. A failed day is a gap. A game's own line shows only with
  10+ products. The 7-day change and chart appear as days accrue; nothing is estimated.
- Outreach and press: point at `/data` and the widget. Never claim a figure the file does not hold.

## 2026-11-16: Collection tracker v2 (history, add by search, backup) and the Pro design (owner: TCG Prices is the flagship)

My collection (`/collection`, `lib/vault.ts`) already valued a browser-kept list from `/prices.json`. v2 adds what Collectr
leads with, with no account and no new service: a value-history chart backfilled from the committed price history
(`/api/history/<productId>`, CDN-held 24 hours, `lib/vault-history.ts`: TCGplayer market price in US$, what today's items
would have been worth each day, starting on the first day every item has a price so the total never jumps), add-by-search
on the page itself, and a save/load backup file for moving the list between devices (items and quantities only). The chart
is labelled as TCGplayer US$ because it is a different number from the headline total (cheapest in-stock store price in
the visitor's market); never present them as one. The chart reads the 60 most valuable items. Nothing is stored about
anyone and no page reads a cookie.

**Pro is designed, not built, and payments stay off (owner's call on price and billing).** It follows the Dex Premium
pattern (`strategy/premium-rework-2026-11-16.html`): sign-in by emailed link and the Rift-signed token, plans in Rift's Stripe,
so this site still holds no address and no mail key. Free keeps everything above, 60 days of history, the cheapest price,
every store row and the price-drop alerts through the shared service. Pro adds 365 days of history, CSV export (formula-safe),
no inline ad strips or phone dock (price tables, order and paid rows stay), and a synced list across devices. Never gated:
the cheapest price, store rows, alerts already free. No Pro button or "coming soon" shows until the token path exists.

## 2026-11-16: As many stores and listings as possible: title matching for every crawled shop, wider band, no domain rule (owner)

Owner: "as many stores as possible, we don't need to be that strict, at least 10,000 to 20,000 listings for each TCG, don't be too
strict on recognizing which stores are legit". Measured first (2026-11-16 data, store offers without TCGplayer): Pokémon 41,675,
MTG 39,120, Lorcana 8,862, Pokémon Japan 5,772, One Piece 5,042, Yu-Gi-Oh! 4,261, Riftbound 2,543, every other game under 2,000
(Flesh and Blood 548 on 93 products); 1,319 stores. The last crawl refused 127,224 listings as `no-id` and 55,235 as `unconfirmed`.
So 10-20k a game is out of reach for the small games whatever the filter: it is products × stores, and Flesh and Blood has 93
sealed products. The lever is the `no-id` pile.

Changed: (1) `pickByTitle` now runs for EVERY crawled shop, not only `own-stores.json` (all its other guards stay: in stock,
one product across games, its own product type, quantity one, jumbo agrees, handle agrees). (2) Its price band is 40-250% of
TCGplayer's market, was 60-160%; the single-offer floor (50%) and the 4× band downstream still apply. (3) The `no-domain` vetting
rule is retired: a shop on `*.myshopify.com` is no longer refused; the blocklist (chromavaults.myshopify.com stays) and
`too-cheap` still are. (4) New hard floor: a placeholder price (99999, 999900, 999999 cents and the like) is refused
(`refused.placeholder`). Kept: blocklist, HBT Collectibles ban, never an eBay price, no wrong-product guess beyond the above.
Re-measure listings per game after the next import; if wrong matches show up, tighten the band first, not the guards.

## 2026-11-16: AI places id-less store listings (owner: as many listings as possible, light filtering)

The crawl takes a listing only by the TCGplayer id it carries (own-list shops aside), so of ~200,000 listings read a day about
4,000 were taken. The owner's call for TCG Prices (2026-11-16): reach 10,000 to 20,000 listings per game, "don't be too strict on
the errors". A pilot measured Sonnet 5.5 against listings whose id is known: 187 right, 1 wrong of 188 answers (99.5%); Haiku was
silent on most. The shadow pass (`scripts/ai-shadow-match.ts`, `ai-shadow-match.yml`, dispatched by hand) asks Sonnet about each
in-stock, sealed-looking id-less listing (a shortlist of 25 catalogue products, "null if unsure"), runs deterministic guards on the
answer (product type, multi-pack, foreign/unfit, print and edition words must agree) and caches the decision by store host + title
in `cache.json` on the never-deployed `ai-shadow` branch, so later runs pay only for new or changed titles. First pass: 20,531
id-less listings, 14,582 asked at US$0.0017 each, 4,854 placed, 3,839 of those through the guards.

- **Live, with light checks** (`pickByAi`, `lib/import/crawl.ts`): `refresh-prices.yml` copies the cache next to the crawl and the
  import runs with `AI_SHADOW_LIVE=1` (repository variable `AI_SHADOW_LIVE`, default 1). A decision is taken when the listing is
  in stock with no id, passes the existing unfit / foreign / opened / quantity refusals, the product is sealed (not an insert) and
  of a game the listing was crawled for, the guard passed (or its only complaint is a title naming no product type), and the price
  sits in a WIDE band of 40-250% of TCGplayer's market price (the by-title rule for own shops keeps 60-160%). A product with no
  market price is refused. Vetting and the 4x band downstream still apply.
- **Roll back** by setting the repository variable `AI_SHADOW_LIVE` to 0: the next import takes no AI placement and the rows
  disappear. `meta.json` `crawl.aiTaken` counts how many were taken. The by-id rule is unchanged for every other path.
- **Never** an AI answer without a recorded decision, never a call to the model from the import (the import reads a file), never
  an AI placement into a sister's data or the price-history of a product it has no market price for. The pass runs on free
  Anthropic credit only (US$100 Max grant to 17 Dec); when it is gone the cache keeps serving and only new titles stop being decided.

## 2026-11-16: One game per guide, one finding per guide (owner: a continuous programme, insightful, long, thumbnails, product images)

Single-game guides (Star Wars Unlimited Carbonite vs standard, Flesh and Blood price vs stock) each test ONE claim the
data can settle, never a restated list (`/games/<slug>` owns the list). New tokens: `{{study:setboxes:<game>}}`,
`{{study:variant:<game>:<Word>}}`, `{{figure:<product id>}}` (the stores' and TCGplayer's own photo, hotlinked, with its
live price) and game-keyed facts (`{{fact:carbMedian:swu}}`). Thumbnails come from the shared generator
(`/mnt/project-files/seo/blog-generator/thumb-render.mjs`, real numbers on the chart, dated). Prose names no card text, pack
count or print run it cannot source; an inference is labelled as one. `tests/guides-data.test.ts` pins that each thumbnail exists.

## 2026-11-16: Seasons get an event layer (data-event), Black Friday week first (UI/UX squad, owner: a better shared seasonal theme system)

The season (`data-season`, Christmas 1 Nov to 26 Dec) stays the base; a short EVENT stacks on it as `data-event` on `<html>`, so
the Christmas gift guide stays through Black Friday. First event: `blackfriday`, the day after US Thanksgiving minus 7 days to
plus 3 (20 to 30 November 2026; `blackFridayWindow` in `lib/season.ts`, embedded for 2026 to 2032 as YYYYMMDD so the boot script
does no date maths). Its only visual effect is the 3px top hairline turning ONE amber (`--event-amber`) instead of cranberry and
pine: calm three-colour rule, no new colour, no motion, no markup, no layout shift. `?event=blackfriday` previews, `?event=off`
hides. The next events (Boxing Day sales, Lunar New Year) are one more entry in the same list. Ported to the sibling repos by
the same squad; each repo's own `season.ts` stays its own copy, kept equal by hand.
## 2026-11-16: Store prices on cheap products get a high band too (Data Quality)

The store price band (under `OFFER_FLOOR` of TCGplayer's market, over four times it) only ran from a market of US$3 up, so a Japanese Ninja Spinner pack at a US$2.19 market kept bescards' US$109.99 (a box's price), humbletcg's US$33 and gdgames' US$49.95. `storePriceTrusted` (lib/import/sanity.ts) now also drops, under US$3, a price over five times the market and over US$15; the low side stays off there (a cent-level low is normal). Both the sister pass and the own-store pass use it. 25 offers on the 16 Nov data. Not done: the wrong-set handle check (spankyscardshop ST09 pointing at a starter-deck-08 handle), a matcher change that needs its own title tests.

## 2026-11-16: Index audit, and the sitemap cut by kind of page

Search Console (bill.jyang101) on the first audit, two days after launch: the one sitemap (`/sitemap.xml`, 5,034 URLs) was read on 16 Nov with no errors; Google had crawled four URLs (the home page and three game hubs, 14 to 15 Nov), judged all four "Crawled - currently not indexed", and indexed none. No technical cause was found: robots.txt allows everything but `/api/`, `/go` and query strings; pages are server-rendered with full link lists. It is a domain two days old with no inbound links, so the levers are links, internal links and patience, not a fix to the markup.

What changed: `/sitemap-index.xml` lists `/sitemaps/<kind>.xml` (products, sets, games, guides, sealed-hubs, pages), the same URLs as the main sitemap cut by kind (`lib/sitemap-split.ts`, `tests/sitemap-split.test.ts`), so Search Console reports indexing per kind. `/sitemap.xml` stays the full list; robots.txt names both. Nothing is added to the sitemap, no URL changes, six-hour CDN cache like every page. Priority pages are requested one at a time, at most five a day, never in bulk.

## 2026-11-17: the AI placement runs after the title rule refuses, not only when it says nothing

Loosening `pickByTitle` to every crawled shop (2026-11-16) made it answer "unconfirmed" for most id-less listings, and
`takeCrawl` only offered the AI placement to a listing the title rule left as "no-id", so the AI took 0 where it had taken
3,133 the day before. `takeCrawl` now asks `pickByAi` whenever the title rule did not take the listing; the title rule's
refusal is still what is reported if the AI refuses too. Roll-back is unchanged (`AI_SHADOW_LIVE=0`). Also logged:
`meta.json` `crawl.refusedDetail` and `crawl.takenByLine` (diagnostic), and a sizing of the sealed focus in the trial
import (`FOCUS_SIZING=1`, `data/crawl/focus-sizing.json`; nothing changes).

## 2026-11-17 — Urgent release for the header-menu click fix

The dropdown items could not be clicked in Safari and Firefox on macOS (the menu closed on mousedown, before the click) and the owner asked for an urgent deploy. The fix was merged earlier on 2026-11-16 without a marker and the manual release was skipped by the 12-hour gap, so this entry lands with `[deploy] [urgent]` in its merge subject (owner: "deploy urgently"). One build.

## 2026-11-17: a culled product comes back when one store has it in stock

Owner's tap on a decision card (as many stores and listings as possible). Sizing from the trial import: widening the whole
sealed focus would add about 4,100 products, but only about 660 have any store offer (2,444 offers), so `minStores` goes
from 2 to 1 (a store has it IN STOCK, any age) and products with no store stay out. A product with no TCGplayer price and
fewer than two offers is noindex and out of the sitemap (`cardIndexable`), so one-store pages are not thin search pages.
Never widen the age or price floors for a product with no store.

## 2026-11-17: sitemap lastmod is the day a product's price moved, not the import time (site loop)

Every `/card/` URL carried the import's own timestamp as lastmod, so all ~3,800 changed every day and Google, which had
read the sitemap with no errors but indexed almost nothing, has no reason to trust the field. `productLastmod`
(`lib/sitemap-lastmod.ts`) now gives a product page the day of its newest TCGplayer reference-price point in `data/history`,
capped at the import time; a product with no history has no lastmod. Pages other than products keep the import time
(their lists do change daily). Same fix FigureCompare shipped on 2026-11-14.

## 2026-11-17: TCGplayer Cyber Weekend note on the deal pages

TCGplayer's Impact email (17 Nov) announced Cyber Weekend 2026: 9AM New York time 28 Nov to 11PM 1 Dec, 10% store credit on all
products (subscribers 13%+). The deal pages carry one text line under the hero from 20 Nov, "on now" from the start, gone after
the end (`lib/cyber-weekend.ts`, read in the browser so a CDN-held page switches off on time). Text only: no banner, no link of its
own, no pop-up, never in a price row or a ranking. Update the two instants next year.

## 2026-11-17: New-release price guides, one per newest set of a game

Bill asked for insightful posts on the newer releases of every game. TCG Prices holds sealed product only, so each new-release guide is a price guide for the whole set's sealed range, built from tokens so the numbers stay today's: `{{price:<id>}}` for a product, `{{ratio:<a>:<b>}}` (new, `lib/post-render.ts`) for one product's price as a multiple of another's, and the existing `{{sealed:<setId>}}` table of every product in the set with the cheapest in-stock store. First three: Pokémon Delta Reign, Magic Star Trek, Lorcana Hyperia City. Rules kept: no pack count or card text is stated (only what the listings carry), no estimate of what a box returns, no eBay or Amazon price. Single-card chase and signature guides belong to the sites that hold singles (Rift for Riftbound), not here.

## 2026-11-17: URL freeze, and two sides of the network, one footer link

Owner, from the Grok growth report (items 5 and 9): stop the sitewide cross-links between the sites, and freeze URLs.
The network now has two sides (`TCG_SIDE`, `sameSide`, `isTcgSide` in `src/lib/family-network.ts`, the same file in every repo): the
card-game and wargame sites on one, perfume, K-beauty, car parts, cameras, figures, sports cards and tech on the other. `clusterSisters`
and `footerSisters` return same-side sites only, so deal and pre-order tiles, the data jobs' copied feeds and the `/our-sites` (or
`/network`) list never cross. The footer keeps its single link to `/our-sites`; the "Every Compare Empire site" link to
compareempire.com is gone from the card sites. SportsCardCompare is on the other side from the card sites (its search results no
longer offer their searches). Where this repo had a repeated block of sister links (a blog "Also from us" aside, "Compare other TCGs"
on every card page, non-card sisters in `SITE.sisterSites`) it is removed. A contextual link from a guide to another game stays.
DexCompare's links read dexcompare.io (the old host is still accepted in a feed until Dex republishes). Not changed: price alerts,
`alert-feed.json`, the family feeds and the sister data reads: they are data, not links. Also a "URL freeze" rule in CLAUDE.md:
no mass path change without a redirect map, agents never flip hosts, no pop-unders or surprise navigation (this repo had none).

## 2026-11-17: Grok growth report: the index gate, a click log, IndexNow on change only, weekly Search Console tracking

Owner adopted the report's recommendations that fit the standing rules. What changed here:

- **Index gate** (`lib/indexing.ts`, `indexSignals` in `lib/data.ts`): a sealed product page asks to be indexed, and is in the
  sitemap, only with 2 or more in-stock priced STORE offers (never eBay, Amazon or the TCGplayer row) from stores read in the last
  14 days, or 1 such offer plus 4 or more history days in the last 30, and only while the catalogue's own import is under 14 days
  old. Everything else is `noindex, follow`, still reachable, nothing 404s or redirects that did not before. Upcoming-set products
  keep the reveal-week exception (any priced listing or reference) but also need fresh data. Today 2,903 of 4,503 product URLs
  qualify (was 4,503, the old rule indexed a TCGplayer reference alone). That is far above the report's "about 300": every
  qualifying page has two real stores, and the history clause is dormant until the history is 4 days deep (it is 3 at most). Query
  variants were already blocked by robots.txt (`/*?`) and canonicalise to the clean URL. `data/gsc/restore.json` (written by the
  weekly Search Console job) can put back a noindexed page that had demand.
- **IndexNow** (`scripts/indexnow-submit.ts`) now sends only never-sent qualifying product, set and guide URLs, and products
  whose cheapest in-stock USD store price moved 5% or more since last sent; no hubs, nothing every refresh, at most 1,000 a run.
  The record is `data/state/indexnow.json`, committed by `refresh-prices.yml` in a separate commit with no deploy marker.
- **Click log**: `/go` links carry the row's position (`r`) and its percent gap to the cheapest in-stock store (`g`); the browser's
  `buy_click` event gains `paid`, `position`, `price_gap_pct`, and `/go` writes `buy_click_geo` (country from
  `x-vercel-ip-country`, paid or store, position, gap) to Vercel Analytics and one runtime-log line. No database, no new egress.
  There is no landed cost on this site (postage is shown, never added), so the rank is the item-price gap. `scripts/paid-click-share.ts`
  sums paid share by AU, US, UK, CA, EU and the rest from an exported log.
- **Weekly Search Console tracking** (`scripts/gsc-weekly.ts`, `gsc-weekly.yml`, ops check "Search Console weekly"): appends one row a
  week to `data/gsc/weekly.jsonl`. It needs Bill's sign-in (a service account added to the property: `GSC_SERVICE_ACCOUNT_JSON`
  secret, `GSC_PROPERTY` variable); until then it is a no-op and the check is amber. Ops check "Index gate" is red if no product qualifies.
- **Inline price alert**: the product page's target-price form is open by default (`defaultOpen`), still inline, no pop-up.
- **Methodology** names its editor (Bill, first name only: the owner can add a surname), what is and is not tracked, and the
  affiliate disclosure; the footer already carried the plain "not affiliated" line. "Prices checked" already shows on product pages.
- **Cyber Weekend per-game hubs: not built.** The 30-day median they need does not exist yet: `data/history` holds at most 3 days
  per product (the site is 3 days old). `/black-friday` and `/cyber-monday` already list the real deals per game (under TCGplayer's
  market price, in stock). Revisit when 30 days of history exist.

## 2026-11-17: TCGplayer data notice in the footer

Grok growth report (2026-11-17), item 8 ("plain not-affiliated footer lines"), and the image-licence report (`/mnt/project-files/seo/grok-2026-11-17/image-licence-report.md`, item 11): TCGplayer's API terms ask for the notice "This product uses TCGplayer data but is not endorsed or certified by TCGplayer.", and no footer carried it. It is now one plain line in the footer, beside the existing not-affiliated lines (which are unchanged). Nothing else changed: no price, link, order or cache rule.

## 2026-11-17: /go treats a request that did not come from our own page as a bot

Impact showed 700 to 800 TCGplayer clicks a day across the TCG sites; Vercel's browser-side buy clicks showed about 165 a day. `lib/bot-click.ts` already sent a crawler on untagged
by User-Agent, Accept-Language and Sec-Fetch-Mode; DexCompare found on 15 November that a crawler with a whole browser's headers passes those (2,835 go_clicks on a day with 632
visitors). The same rule is now here: a Sec-Fetch-Site other than same-origin or same-site (a /go URL opened directly is "none", one followed from elsewhere "cross-site") is a bot;
an absent header is left alone. A bot is still sent on, untagged, and nothing is logged. A bot clicking in a real browser on our page still passes; that needs a Vercel Firewall rate limit.
## 2026-11-17: Back in stock page (restock tracker, first test)

Bill picked a restock feed from the new-opportunities list. `scripts/restocks.ts` (a step of `refresh-prices.yml`, after the import, never
fatal) compares each price shard with the last commit and records every independent store's offer that was sold out (flag 0) and is in stock
(flag exactly 1, never a pre-order) now, in `data/public/restocks.json` (7 days, 800 events, one per product + store + variant per day).
`/restocks` lists them (revalidate 86400, not in the sitemap yet, linked from the nav's "Deals & stock"). Real check before building: the
committed files of 16 Nov 02:29 UTC and 17 Nov 05:17 UTC show 292 restocks on 203 products among 123,649 store offers (304 went the other
way). Display only: never a sort, deal, alert or price claim, TCGplayer/eBay/Amazon rows never count, and the stock can change between checks
(the page says so). The first file was seeded once from that same comparison (`RESTOCKS_BASE`/`RESTOCKS_AT`, backfill only). Ops check "Restock
tracker" (amber when missing or over 30 h old). Next: look at `/restocks` visits and return visits after a week before putting it in the
sitemap, adding an RSS feed or a Discord post; sealed price trend ("Sealed Intel") is the second test.

**Addendum, same day:** `/restocks.xml` (RSS of the newest 50, revalidate 86400) and `scripts/restocks-discord.ts` (a workflow step, a no-op until
the `DISCORD_RESTOCKS_WEBHOOK` secret exists; at most 10 lines a run, no mentions) carry the same events. The sealed price trend idea ("Sealed
Intel") is parked on this site: `data/history` holds the TCGplayer market series, only since 15 Nov, so a trend is honest from about 1 Dec
(14 days). Rift's sealed history is the cheapest in-stock store price per group and moves with stock (Origins box US$60 to US$218 in 30 days),
so it is not used for a trend.
## 2026-11-17: Quick view: price history at the very bottom, at most 10 rows (owner)

Owner, 2026-11-17: the price-history chart at the top of the quick view is "not even that valuable". It now sits at the very bottom of the panel, below the rows and the ad pair, and the quick view lists at most 10 rows (`maxRows`): the pinned eBay and TCGplayer rows first, then the cheapest others, with "N more listings on the full page" (the page and "See price history and details" still show everything). The Cheapest price box and the Add to cart buttons are unchanged. Paid rows, their order and wording are untouched in every A/B arm (Dex and MTG tests, 20 Nov to 3 Dec).

## 2026-11-17: The sitemap lists the strongest 1,200 products, growing 300 a week (Gemini SEO report; owner's yes)

A Gemini report suggested a 150–250 URL sitemap for the new domain, widened as Google indexes it. The owner said cutting further is fine. `app/sitemap.ts` now lists every indexable
sealed product ranked by fresh in-stock store count, then 30-day history points (`rankForSitemap`, `lib/indexing.ts`), capped at `sitemapProductCap()`: 1,200 from 17 Nov, +300 a week, at most 2,900 (the
previous size). Pages outside the cap stay indexable (the gate is unchanged) and are found by links; IndexNow and the weekly GSC index diet are unchanged. A weekly step stands in for "expand once
80% of the last batch is indexed"; if Search Console shows under half of the first 1,200 indexed by 1 Dec, hold the cap. `tests/sitemap-cap.test.ts`.

## 2026-11-17 AI assistants: count their visits, and say how to cite us

Crawl access, llms.txt, JSON-LD and the open CSV/index were already in place; what was missing was any way to see whether AI answers send visitors. `AiReferralTracker` (client, once per session) reads `document.referrer` and `utm_source` (ChatGPT adds `utm_source=chatgpt.com`) through `lib/ai-referral.ts`, sends the Vercel Web Analytics event `ai_referral` (assistant, landing path) and tags later `buy_click` events with `ai_source`. Read it in Vercel → Analytics → Events, filtered by `assistant`. Nothing is stored beyond sessionStorage. llms.txt gains a "Citing these prices" block: dated prices, the CSV/index URLs, the licence and a suggested credit line. No spend, no new route, no change to ranking or links.

## 2026-11-17: Fiverr first-time-shopper review of DexCompare, applied here (owner)

The owner bought a professional first-time-shopper QA review of DexCompare and asked for every finding that generalises to reach every site.
Applied here (the full reasoning is in DexCompare's DECISIONS.md, same date):

- **Cart hand-off:** the cart drawer opens with "You pay each store on its own site. We never take payment." (normal-size text, first thing in the
  drawer); "Total before postage" became "Estimated total (before postage)"; the add button's tooltip says you pay at the store. The label stays
  "Add to cart" (owner, 2026-11-14: a literal "Add to cart" on every row).
- **The quick view sets the tab title and description while it is open** and restores them on close (the tab used to keep the list's title).
- **A total beside the shipping figure** on a row that charges postage ("+ $X shipping · ≈ $Y total").
- Already true here, no change: an eBay or Amazon row is never "the cheapest" or "Best price" (`neverCheapest`), so the table never contradicts its own headline.

## 2026-11-18: The return nudge, a targeted prompt for a visitor who has clicked a store (owner)

Earnings fell and the owner asked for "targeted ads … in very subtle ways". The leak: about 70% of buy clicks go to stores that pay nothing, and
Amazon clicks fell to near zero on 13 Nov. The one targeted placement shipped (the owner asked for it explicitly; it applies the rule "no pop-ups
for new visitors" by needing a store click first): after a click on a STORE row, when the visitor comes back to the tab (away 4 s or more, within
30 minutes), a small dismissible card says "Back from <store>?" with the same product's eBay and TCGplayer links already on the page, labelled Ad,
rel sponsored, `from=<placement>_nudge`. Once a session, 20 s or ✕ or Esc, never Amazon, never a price or "best", yields to the rating card.
**Measured, not assumed:** half the visitors are the control arm (localStorage `rn-arm`). `nudge_eligible` fires for both arms; `nudge_shown` and
`nudge_click` for "on"; every `buy_click` carries `nudge_arm`. Lift = paid (eBay or TCGplayer) buy clicks per `nudge_eligible`, on against off, plus
the placement's own clicks (`from` ends `_nudge`). Rollback: remove `<ReturnNudge />` from the root layout. `lib/return-nudge.ts`,
`components/ReturnNudge.tsx`, `tests/return-nudge.test.ts`.

## A phone bottom nav, opt-in first, built to avoid what killed Rift's — 2026-11-18

Owner liked Catchback's bottom bar. Rift deleted its own on 2026-09-18 (TCGEmpire DECISIONS.md) after three fixes for one fault: it
computed where the browser's address bar was (`100lvh - 100dvh`, then a `visualViewport` "lift") and floated under pinch-zoom and on a
Z Fold. This bar does NO position arithmetic: `fixed inset-x-0 bottom-0` (the placement the ad dock has used since 2026-11-06) plus
`env(safe-area-inset-bottom)`, moved by `transform` only. `tests/bottom-nav.test.ts` fails on lvh/dvh/svh or a `visualViewport` height.

- Tabs: Home, Search, Deals, Cart (opens the cart drawer), Menu (opens the existing menu). Browser only, below 768px, nothing in the
  server HTML. Hides on scroll down (10 px of real movement), shows on scroll up and at the top; hidden while zoomed, while a text
  field has focus, while any open dialog / the menu / the cart drawer is up, on a buy-bar page, and whenever an Add to cart button is
  in the strip it would cover. The ad dock yields to it (`html[data-bottomnav]`), so one bar at a time.
- `SITE.bottomNav`: "optin" (only `?bn=1`, kept in localStorage; `?bn=0` clears), "on", or "off" (rollback; ignores `?bn=1`).
  Shipped "optin": the owner tries it on his own phone before anyone else sees it.
- Found on the way: the closed cart drawer is always in the DOM as `aria-modal="true"` (inert and aria-hidden while closed), and
  `AdDock`'s "a dialog is open" check matches it, so the dock may never show on this site. Not changed here; see the thread.
## 2026-11-18: cart checkout opens every store or none (owner)

Checkout (`openAll`, `src/lib/cart-checkout.ts`) opens one blank tab per store inside the click, and only when every one opens does it send each to its store's own tagged link. If the browser refuses any, it closes the ones that opened, visits nothing, and the drawer shows the allow-pop-ups steps and a "Try again" button. Before, the first store opened and the rest were refused, which left the visitor with one tab. Chrome 157 on dexcompare.io and on url-opener.com (the owner's model, which does the same close-and-ask) both give one tab until pop-ups are allowed for the site; with them allowed, all open. No browser API grants that permission from a click, so the steps stay.

## The bottom nav, made smoother — 2026-11-18

Owner tried `?bn=1` on his phone: good, "a bit of lag". Changes: no backdrop blur (it repaints every scroll frame on a phone; the bar is
opaque); the bar always slides on `transform` and hides AFTER the slide (it used to pop out); the scroll handler reads `scrollY` only, no
React state and no layout reads (an open dialog and an Add to cart button in the bar's strip are cached, refreshed by a
MutationObserver and an IntersectionObserver); it shows on the first 4 px upward flick (hides after 10 px down); tabs have instant
`:active` feedback and `router.prefetch` on touch-down. Measured at 4x CPU throttle on an iPhone-sized viewport: frames over 33 ms
58 with the bar vs 68 without. Owner: happy to have it on every site.
## 2026-11-18: Search and sort the movers by % gain or loss (visitor feedback, RiftCompare)

A RiftCompare visitor asked to "search and sort index by % of gain or loss (better than just toggling the gainers or losers button)". `/movers`
now opens with one list (`MoversTable.tsx`) of every product in its four lists, merged per product with both its 7-day and 30-day change: a
search box, a "Sort by" menu (biggest % move either way, biggest gain, biggest loss, price, name), a 7/30-day switch and a Risers/Fallers
toggle. It reads the rows the page already ranks (`movers()`), so no new data or fetch; every % is the product's own TCGplayer market change.
The four lists stay below it. It hides itself until there are two movers.
## 2026-11-18: Gap crawl, Bandai's games at the stores BandaiCompare does not list

Site loop, per-game coverage report (`scripts/coverage-report.ts`, 17 Nov import): Union Arena had 94 of 151 products with
no in-stock store, Fusion World 50 of 84, Digimon 32 of 112. Their store rows came only from BandaiCompare (318 store
entries, about 190 kept products after its cull) and from the 9 / 24 / 68 own-list shops whose collections name them; the
crawl took 6 Union Arena and 19 Fusion World listings on 17 Nov. The rest of the 1,355-store directory (Dex, MTG, YGO and
the other sisters' shops) was never read for those games, though many sell them.

- `GameLine.gapCrawl` (`ua`, `fw`, `dg` in `site.config.ts`): the weekly probe reads those games' `ownCrawl` words at a
  directory store ONLY when BandaiCompare's own store list (from `SISTER_DIR`) does not name its host. A sister list not
  checked out means the game is read nowhere. The crawl words (`crawl`) stay for games no sister covers
  (`tests/crawl.test.ts`), so "no store is visited for a game a sister covers" still holds at every store that sister reads.
- The uncovered games keep their collections and their slots: a collection an uncovered game claims is never re-read as a
  gap game's, and gap games take only the slots of the 8-a-store cap the uncovered games leave (`capWithGap`). With no gap
  option the probe's result is byte for byte what it was.
- `addCrawlOffers` (import): a sister's row for the same store, market and product always wins and the crawl's is left out
  (a store BandaiCompare added after the weekly probe). Listings are taken by the same rules as every crawl listing (id,
  title rule, AI placement), so matching is not loosened.
- Measure after the next probe (Sunday) and the import after it: Union Arena / Fusion World / Digimon products with 0
  stores, against 94 / 50 / 32. If it lifts them, the same flag is the way for another sister's thin game.

## 2026-11-18 — Accounts on TCG Prices (one network account)

Owner (18 Nov): expand accounts beyond RiftCompare and OP Compare, team decides. TCG Prices plugs into RiftCompare's sister account
service like DexCompare and MTG Compare: `/account` (emailed sign-in link; Google once `NEXT_PUBLIC_TCGPRICES_GOOGLE_CLIENT_ID` holds
its own client), `/watches` (every price alert set with that email, any device, with a stop button), `/premium` (RiftCompare Premium:
no banner ads, 200 alerts). A quiet account icon in the header from sm up and "Sign in / My watches" in the phone menu; no pop-up, no
corner card. No back-in-stock button yet: the card page is one CDN copy for every market and needs a per-market island first.
Members' banner ads (`data-ad="banners"`, `data-ad="inline"`) are hidden by `data-adfree`; the price table is untouched.
The browser keeps one token (`tcgprices_premium_v1`); no page reads a cookie or header. Sign-ups: RiftCompare admin Accounts › TCG Prices.

## 2026-11-18: Home pages rank items by demand (owner: "the most popular items should be on the homepage in that order")

The owner wants every site's home page to lead with the items most likely to earn a click, revenue and a purchase. Each home list
(shelf, grid, picks, deals, pre-orders, popular cards) is now ordered by `src/lib/home-rank.ts`, the same pure file in every repo:

- **Demand**, real numbers only: each item's product page views and buy clicks, last 28 days plus the last 7 again (recent counts
  twice), from Vercel Web Analytics through RiftCompare's public `/api/demand/<site>` (`src/lib/analytics/item-demand.ts` there; top
  100 product pages a window, `buy_product` events by product where a site sends them). A buy click weighs 20 views. Log scale, so
  one runaway item cannot take the list.
- **Value**, from the item's own facts: in stock and at how many stores, a paid row with a price, the price (commission is a share of
  it, on a soft curve), a release in the last 30/90 days or an open pre-order, a price under its usual.
- `score = value × (1 + log(1 + views + 20 × clicks))`.
- **Safe fallback:** under 30 views and clicks across a list, demand is ignored and value alone decides; equal scores keep the list's
  old order. `NEXT_PUBLIC_HOME_RANK=off` (Vercel variable) turns it off without a code change.
- **No feedback loop:** the 4th slot, and every 8th after, goes to the best-valued item with no demand yet, so a new item is seen
  before it can be clicked; the 7-day weight lets a leader fall when it stops being clicked.
- **Data path, no database:** the daily data job runs `scripts/pull-demand.sh <site> <file>`, which commits the demand file to
  `main` with no deploy marker (it rides the release). That file's git history is the log of what the ranking saw each day.
- Heroes stay words, search and ways in (owner, 2026-11-13): the ranking orders the lists, it adds no product to a hero.
- Measure: buy clicks per visitor sitewide and on home pages, the week before (11-18 Nov) against the two weeks after the release;
  a demand file under 30 views for a list means that list ran on the fallback and is read apart.

Here: the home page lists (featured shelf, packs, pre-order rows, the newest set's row, deals) are ranked; `data/demand.json` is written into the daily data commit by `refresh-prices.yml`.

## The bottom nav is ON for every phone visitor on TCG Prices — 2026-11-18

Owner tried the opt-in build on his phone (good; lag fixed by the smoother build, verified live) and wants it on every site. `SITE.bottomNav`
is now "on": below 768px everyone gets it; `?bn=0` turns it off for a visitor (kept in localStorage), `?bn=1` back on, and "off" in the
config is the rollback for all of them. Everything else in the 2026-11-18 entries stands.

## "Ask our prices": the Search tab opens a plain-words sheet, no model — 2026-11-18

Owner liked Catchback's chat. Its "chat" is an AI agent that routes a sentence to a filtered page, not a person. Ours (`lib/ask.ts`,
`components/AskSheet.tsx`, `SITE.ask`): rules turn a sentence into (a) our own section pages (pre-orders, back in stock, movers, deals, the
game's hub), (b) a search of the words left after the filler is removed, answered from `/api/search` (CDN-cached), "cheapest" keeping the
lowest-priced matches, (c) a pasted store link to the "is this a good price" checker. No model call, no key, no database, nothing stored
about the visitor; no match says so and offers the search page. It only opens from a tap on the phone bottom nav's Search tab (a plain link
to /search without it, or with a modifier key): never by itself, no bubble, no pop-up. Events: ask_open, ask_query, ask_result_click,
ask_route. An AI-answered version needs the owner's OK and the AI budget; it is not built. Ships with the daily release, not urgent.

## 2026-11-18: "Ask our prices", the in-words answer (built dark)

Owner: the Anthropic balance is fine and the AI freeze is lifted within existing ceilings, so the sheet may answer in words. `/api/ask?q=`
(`lib/ask-ai.ts`): the same rules parse the sentence, `/api/search` finds the rows, then ONE Claude Haiku 5.5 call (no thinking, 220 output
tokens) picks up to three of those rows and writes one or two sentences. The guard keeps the model to our rows: picks are result numbers,
an answer that names a figure not printed on the rows, or a link, is dropped (the picks stay). About US$0.00026 a new question (Haiku 5.5
US$0.10 in / US$0.50 out per MTok, about 1,300 in and 200 out); an identical question is CDN-cached six hours and costs nothing.
Caps: 300 model calls a day per server instance (`ASK_AI_DAILY_CAP`, about US$0.08), 8 a visitor a day (their browser), a button press never
a keystroke. The hard ceiling is the owner's Anthropic workspace spend limit; the instance counter is a soft cap (no database).
OFF until the owner sets `ANTHROPIC_API_KEY` and `ASK_AI=1` on Vercel Production AND `NEXT_PUBLIC_ASK_AI=1` (the button only shows then); off,
the sheet is the rules-only version. Nothing about the visitor is stored. Roll back: unset `ASK_AI`.

## 2026-11-18: Share cards say more, guides and sets get the button, and a share-for-a-deal test (owner)

Owner: "a share feature … a very simple link and a link thumbnail that is very aesthetic and contains enough detail … some
insights … the ability to share pages and guides", then "if you share … you can open Deal Finder … gives incentive".

- The card share image (`card/[slug]/opengraph-image.tsx`) keeps its text-only rule (no photo, ~58 KB) and adds a right-hand
  panel: the market price line over the last 30 days (`sparkPath`, a vector path), the week's or month's move in words
  (`moveNote`, real changes only) and how many sellers have it in stock. Still drawn on first request and kept a day.
- The link stays the page's own canonical URL plus `utm_source=share&utm_medium=<what>`: already short (`/card/<slug>`), and a
  separate short-link host or `/s/<code>` table would add a function, a redirect and a store of codes for no gain in previews.
- Guides (`/blog/<slug>`), set pages and Deal Finder now carry the share button (mediums `guide`, `set`, `tool`).
- Share-for-a-deal: half of browsers (`share_arm` in localStorage, `pickShareArm`) see "Share · get a deal"; after a share
  completes the button opens a small card under itself with today's best store deal in the visitor's market and a link to
  Deal Finder, from the static `/share-deal.json` (`force-static`, built with the deploy, fetched only then). It is the
  visitor's own tap, closes with ✕, and shows nothing that is not free anyway: a store row only, never eBay, Amazon or
  TCGplayer, never a price withheld. The other half is the control. Events: `share { medium, arm }`, `share_unlock { medium }`,
  `share_visit { medium }` as before. Read share rate per arm at two weeks; keep the reward only if it raises shares.
## 2026-11-18: Feedback asks: "Was this page useful?" in the footer, a /feedback page, counted by the daily triage (owner)

The owner: "We need more feedback so can we find a way to get more". One RiftCompare visitor's note (sort the movers by %
gain or loss) became a feature the same day, but across the network three weeks brought about 58 star ratings and fewer than
ten written notes. Rift's own record also holds "too many popups asking for my opinion", so every ask here is inline.

- `components/FeedbackAsk.tsx` (the same file on every site): one line at the top of the footer, "Was this page useful?
  Yes / No". The tap is sent at once (a vote alone counts); only then does an optional "What would make it better?" box
  open. Never a pop-up, nothing fixed or floating, hidden for the rest of the visit on a page already answered, and in no
  quick view (the Dex / MTG quick-view A/B, 20 Nov to 3 Dec, is untouched).
- `/feedback`: the full form (an idea, something wrong, something missing) and "You asked, we built it", the changes
  visitors' notes have led to; add a line there when a note leads to a change. noindex, linked from the footer and the menu.
- Both post to `/api/report` as kind `feedback` (`lib/reports-github.ts`). A note is an inbox file like any report; a bare
  vote is `votes/<site>/<day>/<time>-up|down-<rand>.json`, counted from its file name by RiftCompare's daily *Reports
  triage*, which now prints a 7-day feedback table per site and flags every note for a look. No email address is asked
  for or kept: the thanks shows the site's inbox for anyone who wants a reply.
- This site had no `reports` branch of its own (its report and feedback forms could not save), so its reports now file
  on RiftCompare's (`SITE_REPOS`: `Specifxx/TCGEmpire`, under `inbox/<site>/`), where the triage already reads.
## 2026-11-18: Barcodes on sealed pages (owner: "unique identifiers … are easy SEO results")

Search Console says it plainly (TCGEmpire maintenance task `gsc-identifiers`, 90 days to 15 Nov): on KaeYoung every one of its 22 Google
clicks came from someone typing a product's barcode (318 barcode queries, 862 impressions), ScentCompare's barcodes drew 355 impressions,
and Gundam Compare's kit JANs show up too. TCGplayer's catalogue (`extendedData` "UPC", already read by RiftCompare's Pokémon section)
carries a barcode for about half of the sealed products, so each import now keeps it as `Product.upc` (`lib/gtin.ts`): check digit verified,
an 11-digit UPC given back its leading zero, and dropped when TCGplayer files the same code on two or more products (a case code on every
blister), because it would name the wrong product. Never taken from a store title, never invented.
The product page shows it ("UPC barcode" / "EAN barcode") with the TCGplayer ID, its Product markup carries `gtin12`/`gtin13` and
`productID: tcgplayer:<id>`, and `/api/search` finds a product when the whole barcode or TCGplayer id is typed (exact only). No new URLs.
## 2026-11-18: Leave nudge, an A/B test of a small "Before you go" card (owner: "we could have pop up affiliate clicks")

The owner asked for more clicks on the paid links and said pop-ups that drive them are fine. The return nudge (earlier today) only
reaches visitors who clicked a store; most product-page readers click nothing. `components/LeaveNudge.tsx` (`lib/leave-nudge.ts`) shows
the page's OWN eBay and TCGplayer links for that product in the return nudge's small card, when a reader who clicked no buy link is
leaving: on a desktop when the pointer leaves the window through the top after 8 s on the page, on a phone after 35 s of reading with a
scroll. Never on load, never after any buy click this session, once a session and once every three days per visitor, never Amazon,
never a price or "best" claim, never a modal (a `role=status` card with a close button and an "Ad" label, gone after 25 s), yields
to dialogs, the rating card and the return nudge. Only on `/card/<slug>` and only when the page's own paid links name one product (ad
units that show other products are ignored).

- A/B: half the visitors never see it (localStorage `ln-arm`). `leave_eligible` {arm, trigger} fires in both arms, `leave_shown`
  and `leave_click` in the "on" arm, every `buy_click` carries `leave_arm`, and its links say `from=<placement>_leave`. Lift = paid
  buy clicks per eligible visitor, on against off; read after two weeks (2 Dec). Keep it if paid clicks rise and total buy clicks do
  not fall; otherwise remove it.
- Rollback: remove `<LeaveNudge />` from `app/layout.tsx`.
- Not on DexCompare or MTG Compare until their quick-view A/B test ends (3 Dec), so the two tests never mix.

## 2026-11-18: the Amazon button is amber, and the quick view's "See full page" is a real button (owner)

The owner wants the Amazon row to stand apart from the site's own buy button and from eBay's and TCGplayer's. `.btn-amazon` (`globals.css`) is now a calm amber
(`#F5A524`, hover `#DC8A0B`, 1px border `#B7791F`) with near-black words (`#111`, about 9:1), written with no theme variant so it reads the same in the light
and the dark theme (`tests/contrast.test.ts` measures it where it lists the class). `PriceTable` draws the Amazon row's link with it (the row on the product page
and in the quick view are the same component). The row's order, price, "Ad" pill, `rel="sponsored nofollow noopener"`, tracking and link are unchanged, and the
Cheapest logic is untouched. This reverses the old comment that kept Amazon's own orange off the site; the owner's call, but the Associates agreement's wording on
styling that could pass for Amazon's own is worth a look if Amazon objects. No priced row means no Amazon row (2026-11-12), so there is no unpriced search row to colour.

The quick view's bottom link ("See price history and details", a ghost button) became a full-width `btn-primary` at least 48px tall, "See full page: price history and
details", still pinned under the scrolling prices so it is on screen on a phone without scrolling. One button only. `tests/amazon-button-amber.test.ts` pins both.

## 2026-11-18: the amber of the Amazon button is not Amazon's own orange

The first cut used #FFA41C, which is Amazon's brand orange. Amazon's Associates agreement bars styling that could pass for Amazon, so the button is now a distinct, calmer amber (#F5A524, hover #DC8A0B, border #B7791F, dark text #111): still clearly different from the site's normal buy button, not Amazon's colour.
## 2026-11-18: The cart A/B: half of the visitors see no cart

Owner, 2026-11-18: "I never intended the cart to be like a very big feature … we cannot sustain click leaks." On OP Compare the
share of visitors who clicked a buy link fell from 20-31% (1-13 Nov) to 11-12% on 14-15 Nov, the day a labelled "Add to cart" went
on every price row, with visitors flat (Vercel); OP Compare and Compare Empire have the cart switched off. Here it is a test:
`cartArm()` in `lib/cart-list.ts` puts each visitor in localStorage `cart-arm` "on" or "off" (50/50; storage that fails is "off").
The "off" arm sees no Add to cart button, and no header or bottom-nav cart unless its cart already holds lines. Every `buy_click`
carries `cart_arm`. Verdict 2 Dec: buy clickers and paid buy clicks per arm (the arms are equal halves of visitors). Keep the cart
only if the "on" arm is not lower; otherwise `cartArm()` returns "off" for everyone. Not on Dex or MTG Compare (their quick-view
A/B runs to 3 Dec).

## 2026-11-18: a return-visit beacon, so retention has a number on every site

Owner, 2026-11-18: "we want new visitors and we want to retain those visitors". Vercel Web Analytics cannot tell a returning
visitor from a new one, and Google Analytics runs on only four of the sites (consent-gated on two). `lib/return-visit.ts` keeps one
small localStorage record (`rv`: first day, last day, visit days) and `components/ReturnBeacon.tsx` (root layout, renders nothing)
sends ONE `return_visit` event the first time a returning visitor opens the site on a new day. New visitors send nothing (Vercel's
visitor count is the denominator), so it costs at most one event per returning visitor per day. Properties are buckets only:
`k` = "<days since last visit>:<page type>", `age` = days since first visit, `n` = visit days, `via` (direct, search, email, share,
social, ai, other), plus the arm of each live 50/50 test (`rn`, `ln`, `share`, `cart`, `watch`) so every retention lever reads its
return rate on against off. No id, date or URL leaves the browser. The identical file is in every Compare repo; read weekly by the
retention thread. Rollback: remove `<ReturnBeacon />` from the layout.

## 2026-11-18: "Watch this price" under the price, as a 50/50 test (retention lever 1)

Retention baseline (18 Nov): a RiftCompare account comes back about ten times as often as a plain visitor, yet the sister sites held 5
price alerts between them, because the alert ask was a quiet link under the long price table. `components/WatchPrice.tsx` adds a
one-tap "Watch this price · free email when it drops" button in the product header, beside "I own this", that opens the same shared
alert form in place (RiftCompare's alert service, double opt-in, weekly email still an unticked box). Half of the visitors (localStorage
`watch-arm` = off) see no button; the link under the table stays for everyone. The form now sends a window event `price-alert`
{kind: open | saved, from: top | page}; the page turns it into `watch_open` / `watch_signup` {arm, from}, and `watch_eligible` {arm}
counts once a visitor-day on a product page. Read ~2 Dec: alerts per eligible visitor and the `return_visit` rate of each arm. A button
in the page, never a pop-up. Rollback: remove `<WatchPrice />` from the card page.

## 2026-11-18: "Since your last visit": cheaper since you looked, as a 50/50 test (retention lever 2)

The owner (2026-11-18): "we want new visitors and we want to retain those visitors". A returning visitor had nothing new
to come back to. Now a product page notes, in the visitor's own browser, the lowest prices it showed (`SeenPrice`,
localStorage `seen-prices`, at most 30 products). On the first page of a LATER day, `SinceLastVisit` reads this site's
static `/alert-feed.json` (the same prices the alert service reads, rebuilt every release, CDN-cached) and, when a product
they looked at is now at least 1% cheaper in their market, shows ONE in-page line under the header naming up to three of
them with the old and new price (`lib/since-visit.ts`). Then the noted prices move to today's, so a drop is told once.

- Never a first visit (nothing is noted yet), never a pop-up or overlay, worked out at most once a day, one ✕ hides it.
  It is personal and conditional, so it does not count as the shell's one promo strip.
- 50/50 `since-arm`, assigned only when there is a drop to show: `since_eligible` {arm, drops} in both arms,
  `since_shown` and `since_click` {pos} in the "on" arm. `return_visit` now carries `since` (lib/return-visit.ts
  `ARM_KEYS`, the same file everywhere), so the lever reads its return rate on against off. Read about 2 Dec.
- Nothing leaves the browser but the arm and counts. Same-site paths only; prices are the feed's (store and TCGplayer
  in-stock lows, never eBay, never converted).

## More shareable artefacts: collection card, movers and Deal Finder images (owner, 2026-11-18)

Owner: "we need more shareable artefacts". Ranked by effort against likely shares, cheapest first:

- **Collection value card.** My collection's "Share my collection" now draws a 1200×630 picture of the visitor's own
  totals (value, change since added, item count, three most valuable items, "Track yours free at <host>") in the
  browser with a canvas (`components/vault/collection-card.ts`) and hands it to the share sheet as a file; where files
  can't be shared it saves the PNG and copies the link. No server, no function, no Vercel image cost, nothing sent to
  us. The link is `/?utm_source=share&utm_medium=collection&utm_campaign=collection-card`. Counted as `share
  {kind: collection, how: image|text|saved|copy}` in Vercel, only once it really went out.
- **Movers and Deal Finder share images.** `/movers` (this week's five risers and three fallers) and
  `/tools/deal-finder` (today's five biggest US store deals, the same `shareDeals` rows as the share-for-a-deal card:
  never eBay, Amazon or TCGplayer) get their own `opengraph-image.tsx`, one image each, text only (2026-11-08 cost
  cap), a day in the CDN. Their pages drop the `images` key so the sibling file is the preview. `/movers` gets a share
  button (medium `movers`).
- Already here and not rebuilt: the embeddable widgets (`/embed`), shared lists (`encodeList`) and the card page's
  price-history panel.

## 2026-11-18: "Which tool should we build here next?" (a demand test, not a promise)

Owner, 18 Nov: the other sites lack RiftCompare's tools, which is why Premium only sells there (Rift's sign-ups: 24 from the tool
gate, 11 tool previews, 9 deck tools, 6 set tracker of 152 in 30 days). Before copying any tool here, `components/ToolInterest.tsx`
asks product-page readers, low on the page and never beside a price, a buy button or in the quick view, which of four RiftCompare
tools they want: Best Basket, box value, pull tracker, set tracker. One tap per visitor (localStorage) sends `tool_interest
{tool, page}`; nothing else is stored or sent. Read about 4 Dec: a tool is built on a site only if it clears 5 taps per 1,000
product viewers. Remove the box once read. Plan: /mnt/project-files/strategy/premium-network-plan-2026-11-18.html (project files).

## The weekly Hot 100 at /hot-100 — 2026-11-18

**What.** A new page, `/hot-100`, with its own share image: every product whose TCGplayer market price rose over the
last seven days, biggest rise first, up to 100, each with its place on last week's chart (▲ / ▼ / NEW). Built only from
the committed daily price history (`lib/hot100.ts`, pure; `hotInputs()` in `lib/data.ts` reads one history file per
set). A week with fewer real risers (products worth $3 or more) is the Hot 37, never padded with flat or falling ones,
the same honesty rule as RiftCompare's Hot 40. `/movers` links to it.

**Why.** Owner, 2026-11-18: RiftCompare's Hot chart works on Reddit as a plain link and title and brings real visits;
every site should have one stable URL to post once a week (tagged `utm_source=reddit&utm_medium=social&utm_campaign=hot100-<site>-<date>`).
Rides the next import release; the chart fills once a week of history exists (from 21 Nov 2026). `tests/hot100.test.ts`.

## Titles in each game's own words, and set pages as landing pages (Cardmarket's playbook) — 2026-11-18

**What.** Every set and sealed product title now leads with its game as its players type it, from `GameLine.seo` in
`site.config.ts` (`lib/game-seo.ts`): "One Piece The Dominance of God (OP18) Booster Box & Sealed Prices",
"Pokémon Delta Reign Booster Box & ETB Prices", "Gundam Stardust Trails Booster Box (GD06) Price". Before, every one
said `SITE.gameShort` ("TCG ME06: Delta Reign Booster Box Price — TCG ME06: Delta Reign"), so no page named its game.
TCGplayer's code prefix leaves the name ("ME06: "), a set code is added only for games whose players search by it
(One Piece, Yu-Gi-Oh!, Gundam, Union Arena, Fusion World, Digimon, Vanguard, DBS, Shadowverse, Palworld), and
Pokémon says ETB. Set pages also get: breadcrumbs Home > game > set (product pages Home > game > set > product), the
"older/newer" and "Other sets" links kept inside the set's own game (a Pokémon set linked Magic sets before), the H1
with the game's name, and a short "About" paragraph built only from our data (`lib/set-facts.ts`: release date, the
product types we compare, the cheapest in-stock US booster box against TCGplayer's market price) with links to
`/how-we-pick-stores` and `/methodology`. Product JSON-LD `brand` is the game, not "TCG". URLs, h2s and the sitemap
are unchanged.

**Why.** Owner, 2026-11-18: apply what Cardmarket did (Semrush, "How Cardmarket wins search", July 2026). Its six
steps include metadata templated per game in the community's language, expansion pages treated as high-intent landing
pages with set-specific copy beside the listings, and verifiable trust signals. We write no copy we cannot source: no
pack counts, print runs, MSRP or card text. `tests/game-seo.test.ts`. Read the effect with real Search Console numbers
on 2 Dec and 16 Dec 2026 (set and product pages, non-branded queries).

## 2026-11-18: The dock A/B: the phone ad dock stays up above the bottom nav for half of the visitors

Owner, 2026-11-18: "right above the nav bar, we should have those ads show up … very, very visible for mobile phone users." Since
the phone bottom nav went on (18 Nov) the eBay/TCGplayer dock (`AdDock.tsx`) yielded to it: one bar at a time, the dock only while
scrolling down. `dockArm()` in `lib/dock-arm.ts` puts each visitor in localStorage `dock-arm` "on" or "off" (50/50; storage that
fails is "off"). "On": the dock no longer yields to `html[data-bottomnav]`; it is lifted 57px (the nav's height) with `translate`
while the nav shows, so both bars are visible and neither covers the other (dock 64px + nav 57px, about 15% of a phone screen,
under Better Ads' 30% line). Every other dock rule stands: never on the first screen or a product page, yields to other ad units,
the footer, dialogs and the keyboard, ✕ for the visit, labelled Ad, rel sponsored. "Off": unchanged. Every `buy_click` carries
`dock_arm`. Verdict 2 Dec: buy clickers and paid buy clicks per arm. EPN's Network Agreement (Exhibit A §1.4, §2.5) puts any
promotional method it does not expressly permit under prior written approval; the dock has run since 2026-11-06, this changes only
when it shows. Not on Dex or MTG Compare (their phone A/B runs to 3 Dec).

## 2026-11-18: Back in stock alerts on sold-out products, free for everyone

**Owner** (retention programme, decision card 18 Nov): back-in-stock alerts are free for everyone. RiftCompare's
`/api/sister-alerts` takes `kind: "restock"` with an email alone, under the same double opt-in (TCGEmpire #512).

**What.** `PriceAlertForm` is now two forms behind one name: with an in-stock store price in the visitor's region it is the
price-drop alert as before; with none it is "Email me when it's back in stock" (one email field, `kind: "restock"`). Both are
inline, never a pop-up, on the card page and the top watch strip. A sold-out product is not in `/alert-feed.json`; the service
holds a restock watch while its item is missing and fires on the first in-stock price. Event `restock_signup` {member, region},
read per site with the retention programme on 2 Dec. `tests/restock-alert.test.ts`.

## 2026-11-18: A plain store that is cheapest gets a plain "Best price" tag, not the loud green

Owner, 2026-11-18. The row carrying the Best price badge was drawn loudly (green tint, green chip, the table's one filled button), and
when that row was a store that pays us nothing it pulled clicks away from our paid rows (eBay, TCGplayer, Amazon, Awin / Impact
stores). `bestTreatment()` in `lib/best-price.ts`: when the cheapest row is paid (`isPaidRow`: eBay, TCGplayer, Amazon, or a store whose
link goes through one of our programmes) everything stays exactly as it was; when it is a plain store, the button is the calm one (this site's table already marks no row, 2026-11-14, so there is no tag or hint here). The phone top buy block and sticky bar (`CardBuy`) and the set quick-buy list use that test for their button. Not touched: sort order, which row is cheapest, links, rel, tracking, labels, JSON-LD, feeds, alerts, deal and
price-drop badges. Measure: paid clicks per 100 buy clicks (`buy_click`) before and after. `tests/best-price.test.ts`.

## 2026-11-18: The ad-look A/B: half of the visitors see the sponsored units in their brands' colours

The owner (18 Nov): the banner ads "can look more attractive … more decorated and more highlighted so people can actually click on
them". Since 12 Nov the units have been drawn in the calm palette (ink button, no brand colours). Now half of the visitors
(`lib/ad-look.ts`, localStorage `ad-look`, 50/50, storage failure is the old look) see look "b": the inline eBay / TCGplayer block
gets its brand's stripe along the top (eBay's four colours, TCGplayer's blue), a tint, a filled brand-colour button with a slow
shine, a lift on hover and the price in the brand colour; the phone dock gets the eBay stripe and a filled button; the leave
nudge gets the stripe and a stronger shadow. Paint only (globals.css, "The ad-look A/B", under `html[data-adlook="b"]`): no size,
position, timing, label, wording or rule changes, CLS 0, every motion off under reduced motion. `<html data-adlook>` is set when
a sponsored unit mounts, and buy_click carries `ad_look`. Read on 2 Dec: paid clicks per 100 visitors, "b" against "a"; the
winner becomes the only look. Not on Dex or MTG (their phone A/B runs to 3 Dec).
## 2026-11-18 — The bottom nav is a floating pill, and closing the cart gives it back

Owner, 2026-11-18: "after you open the cart and then you close it, the little bottom navigation disappears", and the nav should be
"the little football field kind of shape … floating above the bottom a little bit" (Catchback's), with the eBay / TCGplayer ad dock
sitting on top of it.

- **The bug.** A header that mounts the cart button twice (desktop and phone copies) mounted two `CartDrawer`s. Only one draws, but both
  ran the scroll-lock effect: the second saved the first's `overflow: hidden` as "previous" and put it back on close, so the page stayed
  locked and `BottomNav` (and the ad dock) read it as an open dialog forever. Now only the drawer that draws locks scroll or checks
  live prices (`mounted` in both effects). Sites with one header button never hit it, but carry the same guard.
- **The pill.** Geometry only, colours stay the site's own: 12px from each side (at most 460px wide), rounded ends, a soft shadow, and
  `bottom: var(--bn-gap)` where `--bn-gap` is `max(8px, safe-area − 14px)`, so it floats above the home indicator without the old full
  safe-area band. `--bn-h` (54px) and `--bn-space` (height + gap) are on `:root`; the stacked ad dock, nudges and toasts sit
  `var(--bn-space)` + a small gap up, and the body's bottom padding follows it. Hidden, it slides fully off-screen (transform only, CLS 0).
- **Measured** (local build, dock stacked): Pixel 7 412×915 nav + dock take 129px (14.1%); iPhone 15 393×852 with a 34px safe area
  143px (16.8%); iPhone SE 375×667 129px (19.3%); the old flush bar took about the same plus the full safe area.

## 2026-11-18: Products of games a sister still ranks for are noindex here (core update)

The November 2026 core update (from 10 Nov) took YGO, Gundam and Cyberpunk Compare out of Google, while MTG Compare,
DexCompare, OP Compare, Lorcana Compare and Rift Compare kept ranking. This site lists the same sealed products as those
sisters, from the sisters' own store rows, so for about 2,800 of its 4,535 products two of our hosts would compete for one
search. Product pages of `mtg`, `pkm`, `pkj`, `op`, `lor` and `rb` (`SISTER_RANKED_LINES`, `lib/indexing.ts`) are live for
visitors, noindex and out of the sitemap; every other game, including the four whose sister already lost Google, keeps the
normal index gate. Set and game hubs are unchanged. Reverse a line only if its sister stops ranking or folds into this site.
John Mueller (Bluesky, 10 Nov) on "crawled, currently not indexed": making a site smaller does not by itself raise its
quality, so this is about not competing with ourselves, not a quality fix.


## 2026-11-19: Core-update quality pass: no ad banners under the hero, fewer links, no leave pop-up, who runs the site

Google's November 2026 core update took several sister sites to near-zero impressions (a quality verdict, not a technical
fault). Owner, 2026-11-19: "all the ads that can negatively impact our indexing let's remove and have more strategically
placed ads".

- **Ads**: the `AdBanners` row under each hero (2026-11-14) is gone from the home, card, set and sealed pages, where the
  page's one native ad block already sits below the content; on a game page the banners move to the foot of the page. On
  a card page that removes the banner row that sat between the buy block and the price table. The exit "leave nudge"
  pop-up is off (`LEAVE_NUDGE_ON = false`). Cross-site cluster tiles are off (`CROSS_SITE_BLOCKS = false`).
- **Fewer links**: the header shows three tools and the tools page, no creators or feedback link, and 6 sets (was 12). The
  footer drops seasonal sale pages, the report, widgets, pre-orders, collection, stores, creators, feedback and
  list-your-store (~27 → ~14).
- **Who runs it**: the about page names the co-founders (Bill and George), says AI tools help build the site and draft
  guides while prices are read by a program, and gives the running cost (about A$790 a month for the group, our books to
  15 Nov 2026). It drops the YGO wording ("structure deck") it was copied with.

## 2026-11-19: The dock A/B ends: the phone ad strip sits above the bottom nav for everyone (owner)

The owner, 2026-11-19: "I want it for all the sites, so people have like an ad on their phone right there." The dock A/B of
2026-11-18 (`lib/dock-arm.ts`) ends early with its "on" arm for every visitor: the eBay (and, where the site has it, TCGplayer) dock is
stacked just above the phone bottom nav whenever it shows, instead of taking turns with the nav. Its own rules are unchanged: after a
scroll, labelled "Ad", ✕ for the visit, never Amazon. `dock_arm` on buy_click now always reads "on".

## 2026-11-19: No ads on Premium, account, collection, watches, sign-in or giveaway pages

A production check on a sister site found /premium opening on phones under ad blocks. Premium promises no ads, and these are
conversion and utility pages, so the layout's ad units (DockAds) stand down on them (`lib/ad-free-paths.ts`,
`AdRouteGate.tsx`, `tests/ad-free-paths.test.ts`).

## 2026-11-19: launch week leads the home shelf (merchandising)

The home shelf's in-demand boxes (`lib/popular-boxes.ts`) multiply the import's score by visitors' page views. A box released
today has no views, so on 20 Nov The Dominance of God, Icons 2027 and Diva Fever (import scores 84 to 92) would have ranked under
Homeworlds (387, from 44 views) and missed the shelf on their own release day. Now a box in its first seven days is ranked by the
import's signals alone and up to three lead the shelf, one a game (`pickLaunches`, `withLaunches`); the demand ranking fills the
rest, no game more than twice. Pre-orders stay in the pre-order tab. Measured as experiment E2 on the merch board: buy clicks per
home visitor, baseline 11-18 Nov, read 26 Nov.
## 2026-11-19 — A calmer home page on a phone

Owner, 2026-11-19: "way too much going on in the mobile version of the home page" (KaeYoung first; the same pass on every
site). Below sm: the hero's region row shows from sm up (the header's region button does the job); each tab of the home
shelf is ONE sideways row (`.home-shelf .pc-grid` in globals.css) instead of a grid four rows deep; "Pick your game" is two
columns of game names with their product counts, and each game's product-type chips and newest set show from sm up (the
game's own page lists every type). Measured on a 390px phone: 9,311 px tall before, 5,053 after. Layout only: URLs,
titles, headings, links, metadata and JSON-LD are the same, the server HTML is the same at every width, and the desktop
page is unchanged. Before adding a block to the phone home page, say what it replaces.

## 2026-11-19: Search-engine-first audit after the November 2026 core update

Google's core-update guidance asks whether a page exists mainly to help people or mainly to catch a search, and names
content "spread across a large network of sites" and re-dating pages to look fresh as warning signs. What changed here:

- **Seasonal sale pages.** The same template put Boxing Day, January sales and Lunar New Year (and Valentine's Day where
  a site has it) pages on every Compare site, indexed all year, each listing the same deals as the Black Friday page.
  `saleIndexable` in `lib/sale-seasons.ts`: Lunar New Year and Valentine's Day pages are never indexed, Boxing Day and
  January sales only from three weeks before the homepage links them until a week after they end; out of season they are
  noindex, follow and out of the sitemap (`withoutOffSeasonSales`). The URLs stay live all year (URL freeze).
- **Honest sitemap dates.** About, methodology, store-listing and similar prose pages no longer carry a lastmod of the
  latest import: their words do not change with prices.

Black Friday and Cyber Monday pages are unchanged (in season). Judge the effect on 1 to 8 Dec against 3 to 9 Nov.

## 2026-11-19 — Accounts: collection needs sign-in, Sign in and Premium visible, Google and Discord, Collection tab

Owner, 19 Nov: "you can only use my collection if you are signed in and the login/signup button should be visible for all sites",
"premium should also be visible", Collection in place of Menu on the phone bar, and Google and Discord sign-in on every site for
retention. `/collection` asks a signed-out visitor to sign in ("I own this" too); the header's account link shows at every width
("Sign in" in words from 400px), a gold Premium pill from md, and the phone menu opens with Sign in and Premium; the phone bar's last
tab is Collection (the header keeps the menu button). `/account` has "Continue with Google" and "Continue with Discord"
(`OAuthButtons.tsx`, through RiftCompare's sister sign-in and its existing apps: nothing to set up), and signed in it is an account
hub. `/account/verify` lands where the visitor was headed. Browser-only: every page keeps one CDN copy. Same as MTG, Dex and YGO.

## 2026-11-19: eBay's button is eBay blue again

Owner (2026-11-19): "our eBay clicks have still stagnated. We're nowhere near our all-time high … I really need to increase it."
Vercel buy clicks: eBay about 240 a day across the network before 12 Nov, about 170 since; 5-11 Nov vs 12-18 Nov DexCompare 706 to
489, RiftCompare 298 to 165, OP Compare 153 to 61. The fall starts on 12 Nov, when the calm palette made eBay's button ink;
TCGplayer, which kept its own blue button, rose (DexCompare 545 to 779, MTG Compare 160 to 363). So eBay's buttons wear eBay's own
blue again (#3665f3, white ink, fixed in both themes) on every site; nothing else about the rows changes (no outline, tint, order or
label), and the cheapest row keeps its mark. RiftCompare and OP Compare had started a 50/50 the same morning; it ended for
everyone. Read: eBay buy clicks per 100 visitors, the week after release vs 12-18 Nov.

## 2026-11-19: The price history chart draws two lines, OP Compare's look (owner)

Owner: "I really really like opcompare's price history where you have the tcgplayer market price as well as the cheapest
price locally. Can we pls copy it across all our tcg websites?" `components/PriceHistory.tsx` replaces `PriceChart.tsx` on
the product page and in the quick view: the cheapest in-stock store price in the visitor's market (solid red, from
`data/store-lows`, its own currency, a day with nothing in stock is a gap) against TCGplayer's market price (dashed gold,
`data/history`, converted at the import's rate outside the US and labelled "converted"), Now / Low / High / change from the
store line, 7D / 30D / 90D / All tabs only where the history is longer, and a crosshair tooltip with both lines. Either line
draws alone where the other has no data. The axis ends on the import's own day (`historyThrough()`), never the clock, so
the server and browser draw the same chart. Pure maths in `lib/history-chart.ts`, pinned by `tests/history-chart.test.ts`.
## 2026-11-19 — A graded-slab variant never prices the raw card

A store can sell a raw card and its slabs as variants of ONE Shopify product ("Near Mint" A$344, "Graded - Beckett
9.5" US$115, found on OP Compare). `pickVariant` took the cheapest in-stock variant, so the slab priced the card.
It now drops every variant `isGradedVariant` reads as a slab (PSA, BGS, CGC, SGC, Beckett, TAG/AGS grades, Graded,
Slab, ACE grading) before choosing; a product with only slabs gives no offer. `tests/graded-variant.test.ts`.

## 2026-11-19 — Premium keeps what it promises: a year of collection history and a spreadsheet export

Premium's copy promised "a year of value history and a spreadsheet export" for the collection; YGO Compare and MTG Compare had them
and this site did not. Ported from YGO Compare: a member's collection keeps 365 days of daily value (`MEMBER_HISTORY_DAYS`, free: 60),
drawn as a line under each market's total, and "Export to spreadsheet (CSV)" (`collectionCsv`, formula-safe cells). Everything still
lives in the visitor's browser; nothing is sent anywhere.

## 2026-11-19: Sign in is a filled button at every width, and the sign-in flow never names another site

Owner, 2026-11-19: "there should be a login or sign up button, very visible for new … or non-logged in users … I don't want them to
redirect. I don't want the [RiftCompare] logo to appear on any of the site signups."

- Signed out, the header's account link is a filled button in the site's own colour reading "Sign in" from 340px wide (the icon alone
  below that). Every header was measured at 360, 390, 430, 768, 1024, 1280, 1440 and 1536px: the button is on screen with no
  sideways scroll at each. Where the row was full, other items stepped aside (the Premium pill, a sections row or a sponsored link
  move to a wider breakpoint; the menu carries them), never Sign in.
- Copy on the sign-in, account, Premium, watches, alert and privacy pages says "our shared alert service" and "all our price
  comparison sites", never the name of the site that runs the shared account service.
- `next.config.js` rewrites `/account-service/alerts/(confirm|manage|unsubscribe)` and `/account-service/oauth/(google|discord)[/callback]`
  to the shared service, so alert emails and (once the owner registers the redirect addresses) Google and Discord sign-in keep the
  visitor on this site's own address. A rewrite is not a redirect: the address bar never changes.
## Amazon API allowance: mostly ScentCompare, card sites at zero (owner, 2026-11-19)

Amazon's Creators API limit is per Associates account (one a country), shared by every site on it: 1 call a second and
8,640 a day for the first 30 days (the US until about 8 Dec 2026), then 1 a day per US$0.05 of shipped revenue the API
referred in 30 days. The owner: "be very frugal", no Amazon calls for card sites ("people aren't buying on Amazon"), and
half or more for ScentCompare, the best performer. Each site's daily calls (environment variables can only lower them):

| Site | searchItems a day (US / other) | getItems at build (US / other) |
|---|---|---|
| ScentCompare | 2,000 / 600 | 200 / 100 |
| KaeYoung | 600 / 300 | 100 / 60 |
| DexCompare | 300 | 30 |
| MTG Compare, WargameCompare | 100 | 20 |
| Compare Empire | 100 | 30 |
| CamCompare | 150 (AU only) | about 30 (AU only) |
| Rift, OP, YGO, Lorcana, Cyberpunk, Gundam (and kits), Bandai, SportsCardCompare, TCG Prices, Figure, Motor | 0 | 0 |

US total at most about 3,600 calls a day (ScentCompare about 61%, ScentCompare and KaeYoung together about 81%), against
8,640 until about 8 Dec 2026 and a revenue-based limit after it (1 a day per US$0.05 of API-referred shipped revenue).

Here both defaults are 0: no search, no price call; the Amazon row keeps its tagged search link. Raising them is the owner's call.

## 2026-11-19: [urgent] needs eight hours too: a network ceiling of 57 builds a day

[urgent] in a commit subject used to skip the 12-hour gap altogether. On 17 and 18 Nov the network built production 94
and 137 times a day, almost all of them [urgent] (about eight builds per site per day), and Vercel reached $10.27 a day
against the $6 cap: every build rewrites the ISR cache and burns build CPU. `scripts/vercel-ignore-build.sh` now builds an
[urgent] commit only when production last built at least `URGENT_MIN_GAP_HOURS` (8) ago; a plain [deploy] still waits 12.
So one site builds at most three times a day, and the 19 production projects at most 57 a day (normally about 25).
Batch urgent changes into one release instead of one per merge. Pinned by `tests/deploy-gap.test.ts`. The same change
went to every Compare site's gate.
## 2026-11-19 — Sealed Sniper: verified restocks and price drops on Discord (boardroom move N2)

The Compare Empire Discord gets a cross-game "Sealed Sniper" channel: after each import (twice a day), `scripts/sniper.ts`
posts restocks (an offer sold out in the last commit and in stock now, `lib/restocks.ts`) and price drops (a market's cheapest
in-stock store price down 10%+ and US$5-equivalent on the last commit) of sealed Pokémon (English), One Piece, Riftbound, Magic
and Lorcana. It replaces `scripts/restocks-discord.ts`, which never had its secret. Rules (`lib/sniper.ts`,
`tests/sniper.test.ts`):

- Headline types only (booster boxes, ETBs, bundles, cases, collections, troves, Commander decks), TCGplayer market US$25+, and
  the price inside a band of that market (restock 60-125%, drop 60-105%, converted for the check only, never shown converted):
  a price far under market is a wrong match, far over is a scalper, neither is news.
- **No false in-stock posts.** Each candidate is asked once at the store itself, Shopify's `/products/<handle>.js`, through
  `lib/import/polite-http.ts` (robots.txt, our User-Agent, a 401/403/429 or challenge stops that store), right before it is
  posted: the variant must be available and no dearer than our price (2% slack); the post shows the store's live price. No
  answer, a non-Shopify store or robots.txt saying no means no post. The post carries the check's time as a Discord timestamp
  (`<t:…:R>`), which every reader sees as "N minutes ago", counting up, plus "the store's page has the final word".
  This is the one exception to "no store is visited for a game a sister covers": at most 8 posts and about 50 requests a run,
  one per product page, never a crawl.
- At most 8 posts a run (5 restocks when drops are waiting), one per product, restocks first, most viewed first. A store's
  restock of a product once per 3 days; a market's drop once per 7 days unless a further 5% lower (`data/state/sniper.json`).
- Links: our product page, `utm_source=discord&utm_medium=social&utm_campaign=sealed-sniper`; its eBay and TCGplayer rows carry
  the affiliate tags. No eBay API call, no eBay price, no mentions (`allowed_mentions` empty).
- A no-op until the repository secret `DISCORD_SNIPER_WEBHOOK` exists. The ops monitor's "Sealed Sniper" check is amber when no
  run has written state for 30 hours, or a run had 5+ candidates and posted none (the store check failing everywhere).
- Read on 14 Dec: Discord members (pass: 150) and visits with `utm_campaign=sealed-sniper`.

## 2026-11-20: the probe also reads each store's pre-order shelf (Job A)

Thin launches on the games we crawl ourselves (DBS Masters Chromatic Ascension, 27 Nov: 1 store; Weiss Schwarz and
Vanguard Persona 30th, Dec: 0) showed that many shops file a new set under a game-less "Pre-orders" or "New releases"
collection before the game's own collection, which the probe never read (Rift Compare fixed the same, TCGEmpire #523).
The weekly probe now names ONE such shelf per store (`choosePreorderShelf`: the largest collection whose handle or title
says pre-order, upcoming, new release or coming soon and names no game by any line's `crawl` or `ownCrawl` words; never
singles, never empty), only at a store already read for at least one game, and gives it to exactly those games
(`CrawlStore.preorder`). The crawl reads it once, after the games' own collections: a listing only there carries those
games, one a game's collection also gave keeps that collection's games, so no listing's game set grows where it was
already read. Every listing still goes through pickId / pickByTitle / pickByAi unchanged: a shelf listing of a game the
store is not read for is refused as before. Cost: one more collection a store at most, (8 + 1) × 4 pages + robots +
currency = 39 under the per-store cap of 40; the 19 Nov crawl used 7,068 of 12,000 requests.

## 2026-11-20: A "Join the Discord" box with a reason, linking the family's one hub

The owner asked why the Discord had 9 members after five months: the only link anywhere went (from RiftCompare's menu) to
a server the owner does not run, with two empty channels and no reason to join. The family now has ONE hub, the owner's
server "TCG Deals & Restocks" (the sealed restock and price-drop feeds on top, a channel per game). This site links its
own never-expiring invite code, so the server's Invites list counts the members each site brings with no tracking of
ours. `DiscordCta` ("Restock and price-drop alerts, free on Discord") sits under the price table on the product page and
in the footer: never above a price, never a pop-up. `tests/discord-cta.test.ts`.


## 2026-11-20: The Hot 100 share image shows rises AND drops (owner)

A Reddit reply to a Hot 100 link post asked for "the biggest drops. I just want to rip and play"; the owner: every snapshot
thumbnail is half biggest rises, half biggest drops. `hotDrops` in `lib/hot100.ts` is the chart's rule the other way (the same
seven days and $3 floor, biggest fall first, from the same history); the share image draws the week's top rises beside its top
drops, and `/hot-100` lists up to 20 drops under the chart. Nothing new is read. `tests/hot100.test.ts`.

## 2026-11-20: A Santa hat on the logo and lights under the header

**Owner, 2026-11-20:** "change the logo for all of our websites so that it's Christmas themed now. Put a Santa hat on top
of the logos … and add some decorations here and there, like some Christmas lights … and yeah, Santa Claus." The owner
asked for hats and lights by name, so they come back after the 2026-11-08 tone-down, kept to the header.

- The logo mark wears a Santa hat (class `xmas-cap` on its wrapper), a string of lights hangs under the sticky header
  (`xmas-garland`), and the home page's gift-guide line, where there is one, gets a small Santa. All of it is the
  `xmas-logo` block in `globals.css`, the same block on every Compare site (RiftCompare's DECISIONS has the history).
- CSS only: three inline SVG data URIs (~2.5 KB of stylesheet), no request, no script, no animation. Every piece is
  `position: absolute` and `pointer-events: none`: no layout shift, no tap caught, nothing in the server HTML changes
  but two class names, so titles, metadata and structured data are untouched. Favicons and share images are unchanged.
- Off switch: `CHRISTMAS_FESTIVE_LAYER` (`lib/season.ts`, the `data-festive` attribute on `<html>`); the Christmas window
  also ends it on 27 December by itself. Remove after New Year: delete the block and the two classes.
- Off switch: `CHRISTMAS_FESTIVE_LAYER` (`lib/season.ts`, the `data-festive` attribute on `<html>`); the Christmas window
  also ends it on 27 December by itself. Remove after New Year: delete the block and the two classes.

## The Hot 100 sells, not just ranks (2026-11-20)

Reddit link posts land on `/hot-100`, and those visitors almost never clicked buy (13–19 Nov, across the network: Rift's
Reddit visitors 0.7%, MTG's 2.9%, MTG's Hot 100 0 of 732, against 12–23% from Google; the buy-clicks boardroom, move 2).
The page now has a "Shop the top risers" strip in the first screen (the top three, `SealedQuickBuy` with
`from=hot_quickbuy`), and every row carries the cheapest in-stock price in the visitor's market and a Buy button
(`HotBuy.tsx`) that opens the quick view, whose table puts eBay and TCGplayer first. Both read only `summaryOf(id).best`,
already in memory for the page: no new data read, no fetch, the page's day-long cache unchanged. Read on 27 Nov and
4 Dec as buy clickers among visitors with a reddit.com referrer; the target is 8% or more.

## One-tap price and restock alerts for anyone signed in (2026-11-20)

As MTG Compare (2026-11-19; boardroom: one-tap restock and price-drop alerts, free for all, alerts stay free). Signed in with any
account (free or Premium), the card page's alert (`components/PriceAlert.tsx`) is one button: "Alert me under <10% below today's
lowest in-stock price in the visitor's market>", with "Pick my price" beside it, or, sold out there, "Tell me when it's back in
stock". The account's token names the address (no email field; no confirmation when the address is verified). Signed out, the
ordinary form, unchanged; the server HTML is that form. Nothing saves or opens by itself.

## 2026-11-20 — buy_click stays at 16 properties or fewer

Vercel Web Analytics silently drops a custom event with more than 16 properties (measured on riftcompare.com on 20 Nov: 9 to 16
arrived, 17 to 19 never did). TCG Prices' buy_click carries exactly 16 and buy_click_geo 9, so none was lost; `tests/vercel-props.test.ts`
now fails if either passes 16. A new key replaces one or folds into an existing key.

## 2026-11-20: The Spread, a monthly sealed price report at /the-spread/<yyyy-mm> (code red boardroom, Data Editor)

The open data (/data) earns links only if someone writes about it; journalists and forums cite a dated report with a headline
number, not a CSV. The Spread is that report: one frozen edition a month (`lib/spread.ts`, `lib/spread-store.ts`,
`scripts/spread-edition.ts`, `data/spread/<id>.json`, `tests/spread.test.ts`), goal earned referring domains.
- **The headline is the spread itself:** for products 3+ stores have in stock, the median gap between the cheapest store and the
  middle store (and the dearest), per market, game and product type. It needs no history, so it is solid from edition 1. Price
  moves over the period and sale days (Black Friday 27 Nov 2026 and Cyber Monday 30 Nov, each against the same weekday a week
  before) are matched-pair: each product's cheapest in-stock store price (data/store-lows) on both days, as shares that got
  cheaper or dearer, because most products do not move in a fortnight and a median change of 0.0% says nothing.
- **Same rules as the open data:** stores only (never a TCGplayer, eBay or Amazon price or a TCGplayer-derived figure, per the
  18 Nov council), never converted, never estimated, groups under 10 products hidden.
- **Frozen.** The script refuses to overwrite an edition; the pages read only the edition file. Corrections are dated lines on
  the page. "Why prices moved" notes are written by the editor after checking (store sell-outs move the cheapest price too), never
  generated. A mover the editor finds is a mismatch is removed by hand and the removal said in the notes.
- Cut by hand after the release holding the period's last day, merged without `[deploy]`/`[urgent]`, riding the next data release.
  /the-spread 404s until the first edition exists, and only editions go in the sitemap.
## 2026-11-20: A "keep up" strip on the Hot 100 (owned audience)

The Hot 100 is where Reddit posts land, and Reddit visitors rarely buy (about 2.3% click a buy button, against about 19% from
Google), and a Reddit visitor who does not buy is gone. Under the first buy cards, before the chart, the page now offers two ways
to come back: the week's biggest price drops by email (the existing weekly email on RiftCompare's shared alert service, kind
"weekly", double opt-in; this site keeps no address) and the Discord hub through this site's own invite code
(`components/KeepUpStrip.tsx`). Inline, never a pop-up, no heading, a fixed minimum height so nothing moves. It is not an A/B
test: it is on for everyone. Measured as `weekly_signup` with placement `hot-100` (an existing event, no new event name) and
the invite's uses in Discord. The email promises the week's drops, which is what the weekly email sends, not the Hot 100 chart
itself.

## 2026-11-20: Sealed Sniper posts one drop a run

Each run of the Sealed Sniper now sends ONE Discord message holding all of the run's checked posts (at most `MAX_POSTS`, 8, under Discord's 10 embeds a message), instead of one message per post. The hub's cap is at most 3 drops a day across all feeds (Owned Audience, 20 Nov): this feed runs twice a day, so it is 2 drops, and DexCompare's #pokemon-deals feed gets the third. Every link carries `utm_content=sniper-<YYYYMMDDHH>` so clicks can be read per drop. If Discord refuses the message, nothing is recorded as posted, so the next run tries those deals again.

## 2026-11-20: Fusion World listings in a shop's "Dragon Ball Super" collection

The 20 Nov crawl refused 88 Fusion World listings as "other-game" (and took only 19 Fusion World listings in all): shops file
Fusion World boxes under a plain "Dragon Ball Super" collection, which DBS Masters' crawl words claim, so the listing carried
only the DBS Masters game and its Fusion World id was refused. Reach the God (11 Dec) had 2 stores. `GameLine.alsoIn`
(`fw: ["dbs"]`): a listing read for DBS Masters whose one TCGplayer id is a Fusion World product is read again as a listing of
both games, so every `pickId` check still decides (photo and id conflicts, product type, quantity, Fusion World's matcher). It
applies only at a store BandaiCompare does not list, the same rule as the gap crawl, and a sister's own row still wins
(`addCrawlOffers`). No title placement, no extra request: the collection was already read. `meta.json` `crawl.alsoTaken`
counts it. Read after the next import: `takenByLine.fw` (baseline 19) and the "other-game: fw" refusals (baseline 88).

## 2026-11-21: the hero's five game links follow this week's hub views (merch M12)

The hero linked the first five games of `LINES` (Magic, Pokémon, One Piece, Yu-Gi-Oh!, Riftbound). In the week to 20 Nov,
`/games/star-wars-unlimited` drew 106 views (all in 7 days) while those five hubs drew 0-4 each, so the most-opened game hub was
not one tap from the home page. `lib/hero-games.ts` now moves a game whose hub has 30+ views in 7 days (`HUB_FLOOR`, so one stray
visit cannot reshuffle the hero) ahead of the fixed order, most viewed first; the rest keep `LINES` order. Still words and links only,
never a product; the home-rank off switch (`NEXT_PUBLIC_HOME_RANK=off`) restores the fixed five. Read 28 Nov: Star Wars hub views
and buy clicks per home visitor against 14-20 Nov.


## 2026-11-21: A Cyber Weekend sign-up under the real drops (owned audience)

The Black Friday and Cyber Monday pages carry one sign-up directly under the real-drops block: the weekly drops email (KeepUpStrip,
placement `black-friday`, email only because the Discord box sits lower on the page) on the sister-alert sites, a free-account
prompt on the account sites. The weekly email has its own Black Friday (27 Nov) and Cyber Monday (30 Nov) editions on RiftCompare's
service (TCGEmpire DECISIONS, same day), so a sign-up before 26 Nov gets the Black Friday one. Inline, never a pop-up; real drops only.

## 2026-11-21: an upcoming product's price band uses the stores' median when TCGplayer's pre-order market is higher

Every sister and crawled row must sit at 50% to 4x of TCGplayer's market (`OFFER_FLOOR`, `storePriceTrusted`). Before release
that "market" is a few early pre-order sales, not a price: Riftbound's Legacy Vault Bundle (29 Jan) read US$94.65 on the 20 Nov
data while Rift Compare's ten in-stock shops in six markets asked US$31-50, so 9 of the 10 were dropped and the page showed one
store against Rift Compare's ten (the Legacy Pre-Rift Kit lost 2 of 3 the same way). On the same data the floor dropped 11 of 39
in-stock Riftbound rows of upcoming products and 24 of 1,126 of released ones (those are real mismatches: a single Champion Deck
filed under its display, a Proving Grounds box at a pack's price), so the floor stays as it is for released sets.

For a product of an upcoming set only, the band is now judged against the lower of TCGplayer's market and the median of the
cheapest in-stock USD price of at least three distinct, unrefused stores (`launchReferenceCents`, `lib/import/sanity.ts`). It can
only fall, never rise above the market; one or two cheap shops cannot move it; the 4x top is then 4x the lower reference, so it
refuses more at the top, not less. Store vetting (the too-cheap median) still judges against TCGplayer's market. The import logs
how many rows the launch reference kept. Read after the next import: store rows on the Legacy Vault Bundle (baseline 1) and
Pre-Rift Kit (baseline 1), then their buy clicks.

## 2026-11-21: The Sealed Sniper posts to Telegram too

The owner asked for a Telegram channel next to the Discord hub (2026-11-21). It is t.me/tcgdealsrestocks. Its bot,
@tcgdealsrestocks_bot, is an admin there, and its key is the `TELEGRAM_BOT_TOKEN` secret, set by the owner's script. Each run
sends the same drop to both places, as ONE message each. On Telegram that is plain text from `telegramText`: Discord's
markup is removed, "checked" becomes an `HH:MM UTC` time, links are tagged `utm_source=telegram` with the drop's `utm_content`,
and the message stays under 4,096 characters. The cap is the same as Discord's (two drops a day from the sniper). A drop counts
as posted when either channel took it. Without the secret, the Telegram step is a no-op.

## 2026-11-21: The launch reference reaches the crawl's title and AI picks too

The 2026-11-21 launch reference (above) judges sister and crawl rows of an upcoming product against the stores' own median, but
only once they are offers. A crawl listing with no id is taken by its title (or an AI placement) only within 40-250% of
TCGplayer's market, and that check runs first, so on our own crawled games the pre-order "market" still refused them before the
median could be read. DBS Masters' Chromatic Ascension box (27 Nov) reads US$414.22 on TCGplayer; its two store rows ask
US$245 and US$333, and any shop asking under US$166 is refused there.

`takeCrawl` now holds a title or AI pick of an upcoming product that only its price band refused (`IdPick.held`), and, once every
store is read, judges it again against `launchReferenceCents` of the cheapest in-stock price of each distinct store for that
product (the held picks and the rows already taken): at least three stores, a median under the market, 40% of that median at the
bottom and still 250% of the market at the top. Every other check of the pick has already passed. Released sets, fewer than three
stores, or a median at or above the market: the refusal stands. Then the offer band applies as before. `crawl.launchTaken` in
`meta.json` counts what it kept. Read after the next import: `launchTaken`, store rows on the Chromatic Ascension box (baseline 2)
and the other upcoming crawled products, then their buy clicks.

## 2026-11-21: A Chrome buying assistant

Bill bought a Chrome Web Store developer account (2026-11-21) and asked for Chrome extensions that act as a buying
assistant and send people to our sites' buy links. `extension/` is one Manifest V3 engine, built per site from
`extension/sites/<id>.json`; TCG Prices ships first.

- **What it does:** on a TCGplayer product page it reads the TCGplayer product id from the URL and, only when
  `/extension.json` has that exact id, shows the cheapest in-stock STORE price in the visitor's market (never eBay,
  Amazon or TCGplayer itself, never converted) beside TCGplayer's market price, with one link to our product page and
  a search link to the game's sister site. The popup searches the same file; "Find the product on this page" fills the
  box from the tab title only when pressed. A right-click search. Never a title match claimed as the product.
- **Why TCGplayer pages:** our sealed product ids ARE TCGplayer's, so the match is exact, and it is where buyers
  already compare. eBay and store pages get the popup's search, not a claimed match ("a wrong match is worse than none").
- **No affiliate injection.** It changes no link on any other site and adds no affiliate code (Chrome Web Store's
  affiliate policy: disclosed, user-initiated only). It earns only through our own pages, which it links with
  `utm_source=chrome-extension` (so its traffic and buy clicks show in analytics).
- **Cost:** `/extension.json` is force-static (built with each release, ~770 KB, ~160 KB gzipped), the extension
  fetches it at most every 12 hours per browser without cookies. No function runs for it.
- **One extension per game site, not 15 copies at once.** Chrome Web Store's spam policy forbids publishing several
  extensions with duplicate functionality, and a strike is account-wide. The TCG Prices extension covers every game
  and links each product's sister site; a sister gets its own extension only where it does something the TCG Prices
  one cannot (e.g. singles on Rift or OP Compare), staggered after the first is approved.

## 2026-11-22: The extension asks for the click

Bill (2026-11-22): the first build was too passive, and should link our flagship game sites. v1.1.0: the panel leads with
"Buy at <cheapest store> · $X", then "Compare all N stores", then "See it on <the game's site>" (DexCompare, Rift Compare,
MTG Compare…), then "Check eBay listings (Ad)". The popup opens on today's deals (US: in-stock store prices 10-60% under
TCGplayer's market, 3+ stores) with a Buy button per row, and lists our TCG sites. Every buy and eBay button goes through
`/go` (host allow-list, affiliate tag where one exists, `from=ext-…` in the click log), never straight to a shop, and is
disclosed on the panel, the popup and the store listing. Still no link on another site is changed (Chrome policy).
`/extension.json` grows to ~2.1 MB (~440 KB gzipped) for the cheapest store's URL per market.
v1.0.0 failed the store's install test: `web_accessible_resources` matches must be `https://host/*`, not a path.

## 2026-11-22: Bot rules never untag a real person

The owner (22 Nov): "make sure that there are literally zero false negatives when you filter bots, and false positives are okay."
A buy link sent untagged to a real person is a lost sale; a bot sent tagged costs nothing we can see. `lib/bot-click.ts` had
untagged anything with no Accept-Language, no Sec-Fetch-Mode, or a Sec-Fetch-Site of "none" or "cross-site". Real people
send all of those: iOS before 16.4 and some in-app browsers send no Sec-Fetch-*, and a link opened from Discord, an email, a
pasted URL or a translate proxy is "none" or "cross-site". "yandex" and "baidu" also matched real browsers' UAs (YaBrowser
builds, baiduboxapp). Now `looksLikeBot` (the one thing that untags) is only an empty User-Agent or a self-named crawler or
script; the header checks moved to `suspectClick`, which at most leaves a click out of the server-side click log, never the tag.
The 10-14 Nov crawler with full browser headers will reach the networks tagged again: accepted by the owner's rule.

## 2026-11-22 — The extension names the product on a store's page only when its words decide it

Bill: "it doesn't work properly" (Good Games' Vendetta Booster Box: "No match"). v1.1.0 put the whole tab title, store name
and all, into the search box and needed 60% of its words to appear in our name; "Booster Box" is "Booster Display" on
TCGplayer, so it failed. Measured on 2,307 real page titles (MTG Compare and DexCompare store titles, Rift Compare's sealed
listings, TCG Prices' own store handles for the other 27 games, eBay and Amazon tab styles, 149 single cards) it named the
right product 59% of the time and claimed a sealed product for 31% of singles.

v1.2.0 (`extension/src/match.js`): the store's name and Amazon's and eBay's furniture are taken off; type words (box,
display, pack, case, bundle, ETB…) decide the KIND, never the name, and a kind that disagrees is never a match (a box is
never its case); the game named on the page and the language must agree; name words are weighted by how rare they are, so
"Mega Evolution Perfect Order" is Perfect Order; a barcode on the page decides outright. The popup reads the open tab's
product data, share title and heading (activeTab + scripting, only the tab it was opened on, nothing sent anywhere) and
names the product only when sure; otherwise it lists the closest. Result on the same set: 87% right first time, 98% in the
top 3, wrong claims 2% (most of those are the test labels' own errors, e.g. "Play Booster" labelled as the sleeved one),
singles 98% left alone. The feed carries each product's sealed type, set name, set code and barcode for it.

## 2026-11-22: The pre-order shelf is a card-games shelf, never another hobby's or one that leaves pre-orders out

The 22 Nov probe (the first with the pre-order shelf, #118) gave 551 stores a shelf, and about one in seven was not a
launch shelf of card games: "No pre-order", "All products excluding pre-orders", "Preorder ohne TCG" (a shelf that leaves
pre-orders out), Games Workshop, Warhammer, board games, Funko, comics, statues, model kits, LEGO and event tickets
(another hobby's, often the store's largest, so it beat the real "Pre-orders" shelf on size), and "2024 Preorders". Each
cost a store one of its 40 requests for listings no game could take. `choosePreorderShelf` now refuses those three
kinds, and ranks a shelf that names card games ("TCG Pre-orders") first, then a plain "Pre-orders" / "New releases",
then the rest (one named after an old set), size breaking ties. It only changes which one collection the probe names;
the pick rules are unchanged. `tests/crawl.test.ts` holds the real handles.

## 2026-11-22 — Sealed Sniper posts a market's first pre-order

On 22 Nov a Canadian store's Delta Reign ETB pre-order (CA$89.99, the cheapest in Canada) took 10 orders in 41 minutes,
most of them not through our tracked links: the link spread in a restock chat. The Sniper now has a third kind,
`preorder`: in a market where no tracked store listed the product on the previous commit (in stock, pre-order or sold out),
the cheapest store now taking pre-orders, inside the restock price band. It ranks above restocks, is posted once per
product and market, and is live-checked like the rest (Shopify reports a pre-order as available). A market with no
offer at all in the previous shard was not read then, so nothing there counts as "first". It is still one drop a run.

## 2026-11-23: "Share this deal with your group chat" on the product page

`components/DropShare.tsx` (ported from DexCompare) sits under the price header: the phone's share sheet, else one line copied with
the cheapest in-stock STORE price in the visitor's market (`dropText` in `lib/share.ts`: never eBay, TCGplayer or Amazon, never
converted, "Pre-order: " when that offer is one) and this page's link tagged `utm_source=share&utm_medium=drop`. A separate component,
so ShareButton's share-for-a-deal A/B test is untouched; event `share { medium: "drop" }`.

**Why.** On 22 Nov a CA$89.99 Delta Reign ETB pre-order at Cardboard Hero took ten referral orders in 41 minutes, almost none through
a click we tracked: the store link had been pasted into a restock chat. People share drops anyway; this makes the link they paste ours.
Owner, 2026-11-23: "apply all these learnings to all the other sites". Read `share` medium `drop` and `share_visit` a week after release.

## 2026-11-23: TCG Prices: a real profile page, and sign-in slides inside the one-prompt-a-visit budget

**Decision.** `/account` signed in is now a profile (`components/account/ProfileHub.tsx`): who, Free or Premium, three tiles (the
collection's value today from this browser's list and `/prices.json`, the price alerts, Premium),, a "get the most from your account" checklist, and the Premium card for a free
account. Signed out, `/account` puts the sign-in slides (`SignInSlides`, "panel") beside the form. The slides sell only the FREE
account, one true benefit each (alerts, the collection, one account for every card site): no price, no
Premium, nothing the copy rules ban. The minimal home page gets no banner. `SignInCorner` (new here; this site had no
corner card): a signed-out visitor is asked for a free account, never money; never on a visit's first page, after a scroll, closed
for 7 days, never on the account pages, never on product pages (`/card/`, where the leave-nudge test runs). It is the visit's ONE self-opening prompt
(`lib/prompt-slot.ts`): it stands down when the rating card, the return nudge or the leave nudge had the visit, and the
rating card stands down after it.
Every sign-in prompt links `/account?src=<surface>`; the sign-in sends it on, and RiftCompare stamps a new account
`sister:tcgprices:<surface>` (TCGEmpire `sisterSignupSource`). Events: `signin_prompt` {surface, step}, `signin_prompt_click`,
`signin_complete` {src, method}, `profile_view`.

**Why.** Owner, 2026-11-22: "Can we significantly uplift the profile pages and the sign in and login incentive ... especially
dexcompare and mtgcompare". In the week to 22 Nov, 118 of 125 new reachable people were RiftCompare accounts and Dex and MTG, with most of the Google traffic, added 6. Owner, 2026-11-23: "keep user experience high and not flooding them with ads and
information" (ops/product-ux/page-budget.md): hence one prompt a visit and nothing on the first page.
TCG Prices runs no giveaway, so its slides are alerts, the collection and one account. Ported from MTG Compare and DexCompare.

## 2026-11-23: Chrome extension 1.3.0: what you'd save on the page you're on, on any shop, and price drops

Owner, 23 Nov: "test out our extension and see if you can improve it significantly". Tried as a shopper, 1.2.1 never
said whether the page in front of you was a good price (it showed our cheapest store and TCGplayer's market price, and
on the Lost Origin ETB our "cheapest" was above TCGplayer's market without saying so), named one store only, and did
nothing outside TCGplayer unless the popup was opened. 1.3.0:

- **The page's own price against the cheapest store.** `extension/src/pageinfo.js` reads the price the page states
  (schema.org offers; Amazon's and eBay's own price elements), and `verdict()` (shared.js) says "Save $18.24 (8%)",
  "✓ the lowest price we track" or "about the same", only in the same currency and only when the page's price is
  40–250% of the store's (a pack's page matched to a box, or a case price, says nothing). On TCGplayer it is the
  product's own lowest listing (its JSON-LD offer whose URL carries this product id), else the market price.
- **The three cheapest stores.** The feed gains `r`: the next two cheapest stores per market as [key, cents], no URL
  (the cheapest keeps `b` with its listing link for 1.2.x; the others link to our page). The feed grows from about
  470 KB to 570 KB gzipped; with URLs it was 860 KB, so they stay out.
- **Price check on other shops, opt in.** Off by default. Turning it on asks Chrome for `https://*/*` as an OPTIONAL
  host permission, and the service worker registers the content script then (`registerContentScripts`). It speaks only
  on pages that describe a product and only when the matcher is sure, as one line in the corner ("Save $33 at Common
  Lands"), opened with a click, with "Hide on this site". Never on our own sites. Matching runs in the service worker
  against the downloaded file: nothing about the page leaves the browser.
- **Watch price.** A star on every card; the watchlist lives in `chrome.storage.local`. Each new price file is checked
  (and an `alarms` tick every 6 hours, which reuses the 12-hour cache): a 3%+ and one-unit drop under the lowest seen,
  or a return to stock, sets a green ↓ badge and, if the visitor allowed the OPTIONAL `notifications` permission, a
  notification. New permission `alarms` gives no install warning, so 1.2.x users are not asked again.
- The popup asks the service worker for search, deals and matching instead of loading the whole file each time it opens.
- `cleanTitle` no longer cuts a title at a dash followed by the product's own name ("Sword & Shield – Lost Origin Elite
  Trainer Box - DXCOLLECTION" was read as "Sword & Shield"): 2,307-title test set 86.7% → 86.8% right first time, top 3
  97.9% → 98.1%, wrong claims unchanged at 1.9%.

Tested on real pages: Common Lands, eBay, TCGplayer, Good Games (20 products, 17 named, 0 wrong, every price read),
Zone 151 (21 products, 18 named, 0 wrong). Amazon refuses automated browsers, so its selectors are untested.

## 2026-11-23: Extension 1.3.1: one honest rating ask

Owner: get people to rate it. The popup (never a page) shows one line, "Saving you money? A rating helps other collectors
find us", only after the extension has sent the visitor to buy once or shown them a saving three times, at least three
days after install. "Rate it" opens the store's reviews tab and ends the ask; "Not now" waits 30 days, twice at most. The
two counters stay in `chrome.storage.local`. No incentive, no review written for anyone, no prompt on any web page
(Chrome Web Store policy and the page budget). Uploaded only after 1.3.0 is approved, so its review isn't restarted.

## 2026-11-23: Gundam joins the gap crawl; its probe words refuse model-kit shelves

Site loop, the first import after the 22 Nov probe: the gap crawl (2026-11-18) took 117 Union Arena listings (6 on 17
Nov) and 338 Digimon (117), and products with no store fell UA 94 → 88, Fusion World 50 → 44, Digimon 32 → 30
(`scripts/coverage-report.ts`). The next thinnest sister game with indexable pages is Gundam: 23 of 82 products with no
store, store collections only at the 52 own-list shops. Gundam Compare's list is 321 shops (163 US); 293 US shops of the
directory are not on it (1,039 in all markets).

- `gun` is a gap game (`GAP_CRAWL` in `site.config.ts`), on the 2026-11-18 terms: read only at a shop Gundam Compare does not
  list, only in the slots the uncovered games leave, a sister's row for the same shop and product wins, taken by id (or
  the crawl's title rules), never a new rule.
- The probe's words are whole words, so `not: ["model kit"]` never refused "Gundam Model Kits": the 22 Nov probe gave
  `gundam-model-kits`, `gundam-kits` and `gundam-figures-model-kits` slots at own-list shops. `gun`'s `not` words now
  add the plurals, kit/kits, the grades (high, master, real, perfect), plastic model, Gundam Assemble (a tabletop game),
  paints and figures. Refuse-only. `tests/crawl.test.ts` pins both.

Read after the Sun 29 Nov 04:15 UTC probe and the import after it: `takenByLine.gun` (22 Nov: 91), Gundam products with no
store (23 of 82). Lorcana (41 of 171) is thinner but noindex here (its sister ranks), so it waits.

## 2026-11-23: The pages past the home page: a filter bar on lists, folded directories

Owner: "we spend so much time on the landing page that we've kind of forgoed the database pages, the filters, the guides, all
the other pages and hubs … revamp and upgrade those." Measured on a 390px phone before: `/sealed/booster-box` 123,022 px tall
(774 tiles, no filter, no sort, unpriced pre-orders of small games on top), `/sealed` 41,085, `/sets` 84,435 (a table whose
last columns were cut off), `/stores` 48,003 (one bulleted list). After: 8,711, 6,419, about 18,000 and 9,233.

- **Type pages** (`/sealed/<type>`, `/games/<game>/<type>`): `FilterGrid.tsx` renders EVERY tile in the server HTML, most
  likely to be bought first (`rankProducts`, the home page's own ranking; it was newest set first), and folds the tiles
  after the first 40 with a class. `ListControls.tsx` is the bar: a name filter, a sort (popular, newest set, price up
  or down, most stores), "In stock now" and, on the all-games pages, one chip a game. It only hides tiles and sets their CSS
  `order`: no fetch, no navigation, no query string (one CDN copy per URL), the choice kept in the hash so a filtered list
  can be shared. Scripts off: a `<noscript>` rule shows every tile and hides the bar. A list of 12 or fewer has no bar.
- **`/sealed`**: ten of each type, most popular first (it was 24, newest first), one sideways row on a phone like the home shelf.
- **`/sets`** and **`/stores`**: `FoldFinder.tsx`, a find box, a jump row (games, countries) and each group folded to its
  first rows (6 newest sets a game; 12 stores a country, most listings matched first) with "Show all". Every set and store
  link is still in the HTML; store links keep `nofollow`.
- Dates read "Jun 26, 2026" (`shortDate`, US first) on the set page, the sets list and the guides; JSON-LD keeps ISO dates.

Unchanged: every URL, title, canonical, h1 and JSON-LD type; the price table and its row order; the one ad block a page,
under the grid; no new prompt, banner or pop-up (the page budget). Only the two type pages' meta description changed two
words ("most popular first"). `tests/list-controls.test.ts` pins the server HTML, the no-fetch bar and the folded directories.

Read 7 Dec: buy clickers per 100 visitors who land on `/sealed/*` and `/games/*/*` (Vercel, 24 Nov to 6 Dec against 9 to 22
Nov), and phone bounce on those paths. If either is worse, put newest-first back as the default sort before anything else.

## 2026-11-23: The deal finder's table fits a phone

On a 390px screen the deal finder's six columns pushed the price, the saving and the Buy button off the right edge, behind a
sideways scroll: the one page whose whole point is the buy click hid it. Below `sm` the Where, Market and Under columns are
hidden and their content folds into the two cells that stay (the store under the name, "−N% · mkt $X" under the price), so a
row is name, price, Buy. Desktop is unchanged. No new copy, prompt or ad.

## 2026-11-23: "Is it worth it?" is written from each product's own data (SEO quality pass)

A live audit of the sitemap's product pages on 23 Nov (24 random pages per page type, `<main>` text without header, footer,
nav and forms; 5-word shingles shared by more than a fifth of the sample counted as template) found a median of **69 words
of a page's own** on `/card/*` here (16 of 20 under 80), against 653 on DexCompare's product pages. The "Is it worth it?"
section was one templated sentence on every product page.

`lib/buyer-read.ts` (pure, the same file as YGO Compare's; `tests/buyer-read.test.ts`) now writes it from the product's own
prices, stock and history: each market's in-stock store count, cheapest and dearest and what the gap saves; the cheapest
US-dollar store against TCGplayer's market price (never converted); one store versus many, sold out, pre-orders only;
TCGplayer's lowest listing; TCGplayer's market price since we started recording it, its tracked range and where today sits;
the set's release and age, the product's rank among the set's priced sealed products and how many of its cheapest pack it
costs. `ebayPrices: false`: no eBay price is ever named here (2026-11-14). On the 1,000 indexable products the section's own
words go from ~25 to a median of 147 (10th percentile 90). `usCheapestQuoted` stays in `lib/product-page.ts` for its test
but the page no longer uses it. Judge on 1 to 8 Dec against 3 to 9 Nov.

Set pages too: `setRead` (same file) writes "<set> prices at a glance" under each set page's grid from the set's own products. The import and marketplace advice sentences that would repeat on every page were removed from both sections.

## 2026-11-23: Clicks that feel instant, on the real URLs (NavBoost)

Owner, 23 Nov: "I want the sites to be very, very fast to use ... clicking all the tabs", with a single-page site of his as the
model (it switches views on a `#hash`, so nothing loads). We cannot do that: a hash route is one URL to Google and breaks the URL
freeze. The same feel the crawlable way, in `components/NavBoost.tsx` (one delegated listener, mounted once in the layout, nothing
in the server HTML):

- **Intent prefetch.** A same-site link starts loading on touch-down, on a 65 ms hover and on keyboard focus (`router.prefetch`),
  once a visit. Only a page somebody is already pressing or pointing at, so it costs about what the click would have. The
  viewport prefetch `components/Link.tsx` turns off for cost stays off (`tests/nav-boost.test.ts` fails on an IntersectionObserver).
- **The main tabs warmed when idle**: `/`, `/sealed`, `/sets`, `/games`, `/tools/deal-finder`, once a visit, skipped on Save-Data
  and 2g. Five CDN-cached hubs: at most five edge requests a visit and no function run while the CDN copy is warm.
- **Feedback inside the tap**: `html[data-nav]` draws a line of light on the top edge from the click until the new page is in
  (after 120 ms, so an instant swap never flashes it). A tile that opens the quick view is left alone.
- Never `/go`, `/out`, `/api`, a sponsored link, a new-tab link or another host.

Measured (production build, emulated phone: 4x CPU slowdown, 150 ms round trip, 9 Mbps; tap to first paint of the new page, median
of 5): Sealed tab 871 → 567 ms, All games 740 → 432 ms; a link that is only prefetched on touch-down 609 → 591 ms (the touch
gives about 100 ms of head start, most of the rest is the phone drawing the page). What is left is page weight, not network:
`/sealed/booster-box` takes 1.4 s to draw on that phone because every product is in the page. Next: make the heavy pages lighter
to draw. Rollback: remove `<NavBoost>` from the layout.

## 2026-11-23: The games get their own menu, and the Sets menu shows the sets people open

Owner, 23 Nov: "our sites' navigation can be significantly improved". Two things were wrong in the header and the phone menu:

- The eight biggest games were filed under "Deals & stock", between the sale and the pre-orders. On a site of 31 games the game
  is the first thing a visitor picks. `navGroups` now returns a "Games" group first; the header row is Games, Sealed, Sets, Deals,
  More (five, the most `tests/shop-nav.test.ts` allows) and the phone menu opens on the games. Deals & stock keeps the sale, the
  pre-orders, the deals, the movers, restocks and the stores. Same links, same server HTML, none added or dropped.
- The Sets menu listed the six newest sets of any game, which few visitors know. It now lists the sets whose products rank
  highest in the home page's own ranking (`rankProducts`, lib/home-demand.ts), titled "Popular sets".

No URL changed.

## 2026-11-23: The Sealed Sniper covers every game our sites cover

The owner asked for the deals hub to "cover all the tcgs we have": the Discord and Telegram feed read as Pokémon-only. `SNIPER_LINES`
now holds Pokémon, One Piece, Riftbound, Magic, Lorcana, Yu-Gi-Oh!, Gundam, Union Arena, Fusion World, Digimon, Star Wars: Unlimited,
Flesh and Blood and Cyberpunk. Pokémon Japan stays out (yen prices). The same checks, bands and caps apply to every game, and a run is
still ONE message of at most `MAX_POSTS`, so the hub's three drops a day hold. So that Pokémon's volume cannot fill every slot,
`spreadGames` puts each game's first `MAX_PER_GAME` (3) ranked events in front and the rest after them: a quiet day still fills its
slots. The hub's price bot copies each drop's posts into the game's own channel (TCGEmpire `scripts/discord-publish.ts`).

## 2026-11-23: Extension matcher: a set of two, a bonus pack or a special edition is never the plain product

The 1.3.0 test on live shops (Collectors Kingdom UK, TCGKing NL) found two wrong names: a single "30th Celebration
Battle Deck" was named as the "[Set of two]" (and told the visitor it was the lowest price), and "ST04: SEED Strike
Starter Deck" as the deck's bonus pack, because TCGplayer writes "Starter Deck 04" where stores write "ST04". `marks()` in
`extension/src/match.js` now reads set of two/three, bonus, special edition (and "ST02A"-style codes) and Gundam Assemble;
both sides must say the same ones or it is no match. "Starter Deck 04" reads as "ST04". It only refuses (and the ST
reading finds the right deck); the 2,307-title set went from 86.8% to 87.0% right first time, wrong claims unchanged at
1.9%. It ships in 1.3.1, which was not uploaded yet. `tests/extension.test.ts` holds the real titles.
The same test at Good Games AU found One Piece singles listed under their booster ("Nami EB05-055 (Extra Booster: …) -
Alternate Art Foil") named as the booster pack, three with a "Save" line. A card code (`EB05-055`, `OP01-001`, `GD01-012`)
or a printing after a dash ("- Foil", "- Alternate Art Foil", "- Normal") now makes a page a single card, whatever kind
of product the words also name. No change on the 2,307-title set.
And at Common Lands US a "Collector Booster Display" page carried the Collector Booster Pack's UPC, so the barcode named
the pack. A barcode still decides a page, except when the page's own words name another kind of product.
On eBay, a "(Seal Damage)" ETB was called the lowest price: damaged, dented, crushed, torn, opened, resealed and empty
now refuse a page, as lots and repacks already did ("unopened" is still fine).

## Black Friday page: one deal list, deals above the fold (owner's review, 2026-11-24)

The owner reviewed DexCompare's Black Friday page and asked for the changes "urgently" on every site: deals above the fold with a
one-line intro, one list with a toggle, a discount badge on every row, filters and sort, sticky section chips, per-row freshness,
delivered price, a sparkline, plain labels, one affiliate disclosure, aligned rows, the store button primary and eBay a text link,
bigger thumbnails, one slim alerts bar, phone rows with 44px targets, and click and scroll tracking per section.

- The page's lists (US "under TCGplayer", each country's "under other stores") are ONE list (`lib/sale-deals.ts`,
  `lib/sale-deals-data.ts`, `components/SaleDeals.tsx`). Each row is the cheapest in-stock store price for a product in one country,
  and both savings are measured against that price; the toggle ("Under TCGplayer" / "Under other stores today") picks the basis
  that badges and ranks, a country select picks the market (the visitor's own once the page loads; the server HTML is the US). The
  struck price is that basis's reference, labelled for screen readers, never "was".
- The strongest 48 rows per country and basis ship to the browser, so the filters run without a request and the page stays light.
- A row whose store was read more than 12 hours ago says so in amber (the store's own `meta.stores[...].at`). Delivered price
  only where the store's shipping was read; otherwise "Shipping at checkout". The sparkline is the country's cheapest in-stock
  store price per day (`data/store-lows`), the last 30 days.
- Clicks keep going through `/go` with `from=<page>_list` (and `_list_ebay`); `bf_section` counts each section's first view
  (scroll depth), `bf_filter` each filter used. The weekly email box became the alerts bar after the fifth row (email, Discord,
  Telegram).

## 2026-11-24: The owner's UX review, site-wide (P0, P1, P2)

The owner reviewed DexCompare on desktop (AU) on 23 Nov and asked for the same fixes on every site, urgently. On TCG Prices
(the sale pages' items shipped in #173 and #174):

**P0**
1. **No interrupting ads.** `lib/visitor-busy.ts`: a focused text field or a key in the last 5 s means nothing self-opens. The
   sign-in slide, the rating card and the return nudge ask it. The return nudge (the floating eBay/TCGplayer card, A/B since
   2026-11-18) covered the page, so it is OFF (`RETURN_NUDGE_ON`); `nudge_eligible` still fires. It also now takes the visit's
   one prompt slot (`lib/prompt-slot.ts`). The leave nudge and the phone dock were already off.
2. **Fresh prices.** Pages said "checked 30 hours ago". Cause: GitHub started `refresh-prices.yml` 4-9 hours late, so its two
   data commits landed 8-9 hours apart and the 12-hour gate skipped every second one (19-23 Nov, every early-UTC data commit:
   "Canceled by Ignored Build Step"). Now the import is timed to the gate, with no release of its own: `freshness.yml` (hourly)
   reads the last production build from its GitHub commit status (`scripts/last-build.sh`) and starts the import 11 hours after it
   (the import takes 64-77 min), so its usual `[deploy]` data commit lands when the gate opens; a scheduled run that would land
   inside the 12 hours stops itself (job `gate`). Red alerts: snapshot 14 h old, live build 16 h old (one cycle plus run time);
   the ops monitor's import check went from 30/54 h to 14/20 h. Each store row says when its price was read
   (`lib/store-checked.ts`: the crawl's last full read, else its sister site's data time).
3. **Sort and filter on every listing** (`ListControls`): price both ways, % under market, newest, most stores; set, release year
   and price band, beside game and stock. No price-per-pack sort (no pack counts in the catalogue; never guessed) and no language
   filter (the catalogue is English).
4. **One visible order.** The product table's stores are one cheapest-first run; every eBay, TCGplayer and Amazon row sits in the
   marketplaces block (item 10). The listing grids had no interruption.
5. **Typo-tolerant search** (`lib/search-fuzzy.ts`): exact words; then shorthand (ETB, UPC, BB, SPC…); then each unmatched word
   swapped for the nearest catalogue word (1 edit for 4-6 letters, 2 for 7+, none for codes), said as "Showing results for";
   nothing at all shows the most popular sealed products. `search_none` and `search_corrected` are tracked (P2 24).
6. **Less above the title.** The one promo line under the header (sale or pre-order) closes with ✕ for 7 days (`StripClose`).

**P1**: product page stores first with eBay, TCGplayer and Amazon under a labelled "Marketplaces · Ad" block (reverses the
2026-11-17 eBay-first order on the product page only; the quick view keeps it), store rows' View deal is the primary button, the
thumbs are hidden on phones and the cart button is a quiet "Save"; the cart is the **Shortlist** everywhere, and says "We sell
nothing" whenever it opens (URL `/cart` unchanged); sticky jump links (Prices, History, Facts, Is it worth it?) and the price
history moved beside the price (left column on a desktop); every discount badge says what it is measured against ("N% under
market" or "N% under median") with the definition on hover; one-line intros with "How it works" on listing, deals and restocks;
a failed product photo is retried once after 1.5 s, then shows the site mark (`ImageFallback`). Not done: delivered price by
default (P1 9), since no store row carries shipping in the data yet.

**P2**: the Deals menu holds five (the sale, today's deals, movers, restocks, pre-orders; the release on pre-order keeps its strip
and its place on the hub, the stores directory moved to Guides); the account link has a tooltip (theme, region and shortlist
had one). Not done here: set logos (no licensed source), the one "Get alerts" component, the 390px template pass.

Click guard: eBay and TCGplayer outbound clicks per 100 product views at release+2d (the marketplaces moved down); if they fall
more than 40% with store clicks flat, the product page's marketplaces block goes back above the stores (owner's call).

## 2026-11-24 — Game hub snippets are written from the data (page scorecard, Job D)

The 23 Nov page scorecard put the game hubs (`/games/yugioh`, `/games/cyberpunk-tcg`, `/games/digimon-card-game`,
`/games/godzilla-card-game`, `/games/cookierun-braverse`) and three game-type hubs in TCG Prices' bottom 20%: page one in
Google (positions 5 to 15, for "yugioh prices", "cyberpunk tcg prices", "digimon card value", "godzilla booster box"), 20 to 58
impressions each over 28 days, no click. Their title and description were one template for all 31 games ("<game> Booster Box
Prices — Every Store"; "booster boxes, cases and starter decks compared…").

`lib/hub-snippet.ts` now writes both from the page's own products: the title names the game and only the kinds it has ("Yu-Gi-Oh!
Prices: Booster Boxes, Packs & Decks"; a type hub "Digimon Card Game Booster Pack Prices: All 44 Compared"), and the description
leads with ONE real price: the newest released product (a booster box on a game hub) that a store has in stock in the US, the
store's own US-dollar price and name, beside TCGplayer's market price. Never TCGplayer, eBay or Amazon as that price, never a
pre-order, never an MSRP or a pack count; with no such offer the price sentence is left out. Pages are CDN-cached six hours, so
the snippet moves with the data, like the set pages' "About this set" lines (2026-11-18). Sister-ranked games' product pages stay
noindex as before; their hubs were already indexable and get the same snippet. `tests/hub-snippet.test.ts`.

Read: Google clicks and CTR on those eight URLs, 28 days to ~22 Dec vs the scorecard's 0 clicks.

## 2026-11-25 — Riftbound Sniper deals name RiftCompare

Every Riftbound deal in a Sealed Sniper drop (Discord and Telegram) now ends with "Every Riftbound price, every day, on RiftCompare",
linked to riftcompare.com/legacy-preorders until 13 Dec and /sealed after, tagged utm_campaign=brand (plan item 4). Rift's Google plan needs brand searches back from about 130 to 170 or more
a week by 15 Dec, and a drop that names the brand next to a real deal is the cheapest way to put the name in front of Riftbound
buyers. Same side of the network, one line per Riftbound deal, nothing for other games (`riftCompareUrl`, `tests/sniper.test.ts`).

## 2026-11-25 — Fiverr usability review (owner's paid tester): search, trust line, a shorter product page top

A paid tester recorded a nine-minute think-aloud on tcgprices.app (UK, then US; transcript in the project files,
`fiverr-review-2026-11-25/`). Verdict: clear, not confusing, would click View deal; asks: make search stand out, say we
compare every store and not only the paying ones, show ratings, and declutter the product page's top. Done here:

- Home hero: the art is dimmer (peak 0.55 to 0.30) and the search box carries a brand edge, solid ground and glow at rest.
  The intro line adds "Every store we track is listed, paid or not, in price order" (true: most stores pay us nothing).
- Product page: the same sentence under the price table, linked to /methodology; the About page's copy brought up to the
  stores-first order of 2026-11-24. "I own this", "Share deal" and the watch button share one row (the collection hint is a
  tooltip, the group-chat share a two-word label). On a phone the price history now comes right after the prices, before
  the alert form (the columns are `contents` below md and their parts ordered).
- Phone price table: a long one-word store name ("LegendsSportsGames") held the table 29 px wider than a 390 px screen, so
  every View deal button was cut off. Names now wrap anywhere, cells and buttons are tighter below sm, the ↗ hides there.

Not done, on purpose: Add to cart/Shortlist and the "Watch this price · free email" wording are A/B arms frozen until 2 Dec
(the tester said they would not use the shortlist; that goes into those verdicts); the alert form stays open under the prices for
the same reason (collapsing it shifts the watch test). A ratings block on the home page is one the owner cut on 2026-11-13
(`tests/minimal-look.test.ts`); a Trustpilot profile needs the owner. Longer history ranges come as the data grows.

## 2026-11-26: The header's string of Christmas lights is removed (owner)

Owner, 2026-11-26: "I don't really like the Christmas lights on the very top." The string of lights hanging under the header
(2026-11-20) is removed on every Compare site: the `.xmas-garland::after` rule is gone from the `xmas-logo` block in `globals.css`
and the class is off the header. The Santa hat on the logo stays, and nothing else of the Christmas layer changes.

## 2026-11-26 — Trustpilot business profile: domain meta tag

The Fiverr tester asked for an outside trust signal. Bill opened a free Trustpilot business account for TCG Prices
(bill.jyang101 login, no tcgprices.app mailbox), so the domain is verified with Trustpilot's one-time meta tag in the
root layout's `<head>`. It carries no tracking and stays harmless after verification. No Trustpilot widget or script is
added (UX guard: no extra prompts or third-party scripts); a plain "Review us on Trustpilot" link may follow once the
profile is live.

## 2026-11-25: A TCGplayer column in the empty right side of a wide window (owner)

The owner, 2026-11-25, on a desktop: "Why are the display ads at the very bottom of the site? … there's so much space on the left and the
right side of the website." (YGO Compare #267 and the sister sites.) The home page's one ad block already sits after the games and sets,
before the reading matter, so it stays. New: `components/GutterAds.tsx` (YGO Compare's) with `sides="right"`, from 1440px wide: one
labelled TCGplayer column in the right-hand gutter, never eBay (this site has no eBay keyset, so an eBay column would be searches with
no price). Sized to the gutter beside the page's 1152px content (about 110px at 1440, 180px at most), 14px clear of it and of the
window; absolutely inside `<main>` with a sticky card, so it never covers or narrows the page, the header or the footer. Browser only
(CLS 0), labelled Ad, rel sponsored through /go under `gutter-tcg`, never Amazon, never on the ad-free pages (`AdRouteGate`) or for
ad-free members. Tiles start after the block's own three. Read: gutter clicks per 100 desktop visitors; if desktop buy clicks per
visitor fall 10%, it goes.

## 2026-11-25: Best Basket as a Premium plan with shipping borrowed from the sister sites

The owner (2026-11-25): Best Basket "on all the sites as premium", after users asked for it. `/tools/best-basket` (noindex, never in the sitemap) takes the shortlist's products and splits them across
stores for the lowest total with shipping. It runs RiftCompare's solver unchanged (`lib/basket-optimize.ts`), the same port as
DexCompare (CompareEmpire #369), MTG Compare (#278) and YGO Compare (#269), whose files these are.

- **Shipping is borrowed, never guessed.** This site measures no store's postage. DexCompare and MTG Compare measure it every
  week at each Shopify store's own checkout. A shop's postage does not depend on the game, so
  `scripts/borrow-shipping.ts` (in `refresh-prices.yml`, never fatal) copies those measurements onto our stores. A store is
  matched by host AND market, never by name, and only in its market's own currency. The result is written to
  `data/shipping/borrowed.json`, which covered 924 of 1,346 stores on the first run. A store with no measurement is left out of
  a basket and counted, never priced at zero. The ops monitor's "Best Basket shipping" check watches the file's age and
  coverage.
- **Rows:** in stock, from a store whose last good read (`meta.stores[key].at`) is under 48 hours old. Never a pre-order (an
  unreleased set, the offer's `preorder` flag, or "pre-order" in the title or link). Never TCGplayer, eBay or Amazon. These are
  Rift's rules after the Sprite Fountain report (TCGEmpire #653).
- **Free vs Premium:** everyone gets the delivered total and the saving. The store-by-store plan (`/go` buy links, each
  store's shipping, the one-store order) is returned by `/api/basket` only when RiftCompare's sister-premium status says the
  token is Premium right now. It is withheld in the response, not hidden with CSS.
- **Placement:** one link on `/cart` once the list holds two or more products. There is no pop-up.

## 2026-11-26: the phone's home page, tidied (one path: the headline, the search, the games in one row, the products)

**Owner, 2026-11-26:** "we should still tidy up the landing page for our sites a little bit, because I think there's just too
much going on, especially for mobile phone." The 19 Nov pass made the shelf one sideways row and the game list two columns; he
still finds the page busy.

**Measured at 390px before:** 5,343px tall. Above the first product: the sale strip, the pre-order pill, the headline, four
lines of sub-text, the search, six game tiles in three rows, the line of counts, the game marquee (the same games again), the
shelf's title, tabs and two notes. The first product began at about 1,150px, on the second screen, and "Pick your game" was
thirty games in fifteen rows, about 1,300px.

**Now, below 640px only:** the headline, the search, the games drifting past as the ONE row of ways in, then the shelf, the
first ten games with a button to all of them, the ad block, the guides and the questions. 3,994px (25% shorter), and the first
products begin at about 590px, on the first screen. Hidden on a phone: the six game tiles (the marquee right under them
carries every game, the same five first, and "All games" is the button under "Pick your game"), the sub-line, the line of
counts, the pre-order pill while the sale strip under the header shows (one promo per page; a visitor who closes the strip
gets the pill back, and the shelf's Pre-orders tab is on the same screen), the shelf's first note where it has two, and the
games after the tenth.

**Unchanged:** the 2050 layer and the marquee, untouched. The HTML is the same at every width, so a crawler, find-in-page and
a desktop see every block; no URL, title, heading or JSON-LD changes; from 640px up the page is pixel-identical (compared at
700px and 1280px). No ad moves: the one ad block is still under the game list, as it was. One element is new in the HTML: the
"All 30 games" button under the game list (`sm:hidden`, a plain link to `/games`, which the hero and the menu already link).
CSS only otherwise, in one block at the end of `globals.css` ("The phone's home page, tidied"); the hooks are `home-tidy` (the
page) and `home-games` (the list). Reverts by deleting the block.

**Read:** phone bounce (non-Reddit) and buy clickers per 100 phone visitors on the home page, and phone visits to
`/games/<game>` from the home page, the week after release against the week before. If game-page visits from a phone fall,
the six tiles come back as one sideways row and the marquee is the one that hides.

## 2026-11-26: The crawl reads set names without TCGplayer's release code

TCGplayer puts a release code in front of the set name for almost every Union Arena (61 of 62), Cardfight!! Vanguard
(70 of 70) and Shadowverse: Evolve (44 of 44) set, and some hololive and Palworld ones ("UE25BT: My Hero Academia
Special Booster", "DZ-LBT02: Lyrical Monasterio Season of Wonders"). `matchSealed` needs every word of the set's name in
the title, so on our own crawl a shop title that did not spell the code could never be placed by its title. On the
catalogue, a title of "<set name> <product name>" placed itself for 1 of 153 Union Arena products, 8 of 111 Vanguard,
10 of 71 Shadowverse. The Amazon matcher already reads names this way (2026-11-14), and nothing explained why the store
import should not.

- The crawl's per-game index is `crawlIndex` (`lib/import/crawl.ts`), `buildIndex` with `stripSetCodes`: the code is one
  more code of the set, not a word every title needs. Same simulation after: 153/153, 108/111, 71/71, and no product of
  any game placed on another that was not already (the 9 One Piece Double Pack Set and 1 Digimon release-event rows
  are the same before and after; the title pick's type and quantity checks refuse them).
- `setCodesInTitle` now also reads a whole release code the index knows ("UE25BT", "DZ-LBT02", "ECP01"); before, the
  two-letters-two-digits shape stopped at "UE25" and read nothing. It only adds codes, so a title naming another set's
  code is refused.
- Every other rule of the title pick is unchanged (in stock, one game, its own type, quantity one, 40-250% of
  TCGplayer's market). The old store pass (`idx` in `import-all.ts`) is left as it was.

**Read:** after the next import, `takenByLine` ua / cfv / sve (25 Nov: 116 / 421 / 124) and the products with 0 stores
(`scripts/coverage-report.ts`; Union Arena 88/154 on 23 Nov), the Union Arena My Hero Academia box (714370, 11 Dec) and
the Vanguard Persona 30th display (710648, 11 Dec), both TCGplayer only on 25 Nov.

## 2026-11-26: BandaiCompare merged into TCG Prices

The owner asked whether BandaiCompare should be split into one site per game or merged into TCG Prices ("we thrive on
sites that are tailored … Bandai Compare has earned us nothing"). The numbers: 4 weeks to 22-23 Nov, A$4 earned, 299
visitors, 1 buy click; its best page in Google had 19 impressions and no click (page scorecard, 23 Nov). The last eight
launches earn A$0-27 a month after 3-7 weeks, and the standing rule is no new site before 18 Jan, so three new sites
would start from the same nothing. TCG Prices already had all three games as game hubs (Union Arena, Fusion World,
Digimon: 357 products to BandaiCompare's 219) and already took BandaiCompare's store prices as a sister. Merged.

- bandaicompare.com 301s every page to its TCG Prices twin, one hop (`Specifxx/bandaicompare`,
  `data/redirects/tcgprices.json`, frozen): 508 pages, 389 to the same path here, the 110 others (93 release-event and
  promo sets with no sealed product here, 17 old Digimon decks and boxes culled here) to the game's hub. Its domain
  stays and keeps renewing.
- BandaiCompare's daily store import keeps running in its own repo, as this site's price feed for the three games
  (`sisters.ts`, unchanged), its 100 eurozone shops of 26 Nov included. Retire it only after a trial import shows our own
  crawl matches it game by game.
- Here: `SITE.family.merged` (`["bandai"]`) keeps BandaiCompare off `/our-sites`, the family block and the sister search
  links; its three evergreen guides (Union Arena star rarities, the card-number guide, fake cards) moved to `/blog`
  under the same slugs. `tests/sister-sites.test.ts` pins it.
- The other sites' shared `family-network.ts` still lists BandaiCompare; its link lands here through the 301.

**Read:** Google clicks on `/games/union-arena`, `/games/dragon-ball-super-fusion-world` and `/games/digimon-card-game`
and the three guides, 28 days to ~24 Dec, against 0; GSC's page indexing for bandaicompare.com should show the 301s
by mid-December.

## 2026-11-26 — Sealed Sniper drops on /restocks, with hot, cold and expired

**Asked:** the COO's OzBargain study, move 1: phase one of a TCG deal board. Visitors vote a Sniper drop hot or cold or
flag it expired, inline, with no sign-in and no prompt, stored on RiftCompare's backend.

**Now:** `scripts/sniper.ts` appends every drop it really posted (Discord or Telegram took it) to
`data/public/sniper-drops.json` (`lib/sniper-board.ts`: id, time, kind, product, store, price; 14 days, 120 at most;
nothing private). `/restocks` shows the newest 20 as cards above the restock list, each with `DropVotes`: one GET of
every card's tally after render (riftcompare.com/api/deal-votes, CDN six hours) and a POST per tap that answers with
that drop's fresh count. No page gains a function or a build step. Votes order nothing: no price, row, badge, feed or
alert reads them. GA gets `drop_view` (a card 60% in view, once a page view), `drop_vote` and `drop_click`, for votes per
100 drop views and the click-through.

## 2026-11-26 — My collection follows a signed-in member, with an opt-in weekly value email

Owner, 2026-11-26 (move 5 of the deal-site study: a sealed stash tracker with a weekly "your stash moved" email; "designed in a very, very
nice way … tested"). The list still lives in the browser (`ce_vault_v1`) and every page still values it from `/prices.json`; for a
signed-in member it is now also kept with their account on RiftCompare (`/api/sister-premium/stash`, TCGEmpire DECISIONS.md, same day).

- `lib/vault-sync.ts` syncs once on `/collection` and on a product page, then 1.2 s after any change, when the tab comes back and when
  the connection returns; one sync at a time. It is a three-way merge against the last list both sides agreed on, and every write
  names the server's revision (a stale one is refused and merged again): an item added on the phone and one removed on the laptop both
  survive, a quantity changed on both keeps the larger, never the sum. A browser that last synced another account takes the new
  account's list and never copies the old one into it. `tests/vault-sync.test.ts`.
- The weekly value email is a switch on `/collection` (`VaultAccount.tsx`), off until the member turns it on, to the account's own
  address. It is a control on the page, never a prompt (the one-prompt-per-visit rule is untouched). The email links only to this site.
- The page: a sync line under the title, a hero card with the total, change pills, a filled value line (members), "Items / Up most /
  Not counted" and the share and spreadsheet buttons together; rows on a grid that keeps name, value and quantity tidy at 360 px; the
  backup file folded away now that the account carries the list between devices. Privacy page updated.


## 2026-11-26 — Brag cards: the stash and "found it cheaper" pictures people post

Community plan move 4 (owner: "the community is really, really important, because when people talk about things, that's when
things really blow up"; target 200 shares in December). A share is worth far more as a picture than a link: it lands in a group
chat, a Discord channel or a story as something to look at, with our address on it.

- One renderer, `lib/brag-card.ts` (the same file in TCGEmpire for the pull card): 1080×1350 portrait, drawn in the browser on a
  canvas, no route, no function, no Vercel image cost. A JPEG of about 200 KB. Dark ground with the site's colour, the product
  photo when it loads cleanly (cross-origin only with CORS, else the card is drawn without it), a kicker, the title, one big
  number, a tone pill, up to three rows and a footer with the address. Text is measured and clipped; the photo takes only the room
  the words leave.
- My collection's share button (the 1200×630 `collection-card.ts` is gone): "My sealed stash", the market total, the change since
  the items were added, the three most valuable lines. Shared as a file where the phone can, else saved and the link copied.
- Product pages: on a phone that can share a picture, and only when the visitor's market has a real gap between STORES
  (`bragGap`: never eBay, Amazon or TCGplayer as the cheapest), the share button sends "Found it cheaper". In the US, when the
  cheapest store is under TCGplayer's market price, that is the saving shown ("$14.52 under TCGplayer market"), the fair
  yardstick rather than an outlier store; otherwise the spread to the dearest store. It never says the visitor bought anything.
  Desktops and products without a gap share the link exactly as before.
- A phone opens its share sheet only shortly after the tap, so the card is drawn ahead in idle time (`prepareBrag`, one cached
  card) and the tap reuses it.
- Counted as `brag_share { kind: stash | saved, how }` (Vercel Analytics) beside the existing `share` events; the link carries
  `utm_medium=brag-card&utm_campaign=<kind>`. Read in December against the 200 target. `tests/brag-card.test.ts`.

## 2026-11-26 — The deal board: /drops, a page per drop, and a Hot order

**Asked:** the owner, on the OzBargain study ("can we get these implemented ASAP … designed in a very, very nice way …
tested … state of the art"). Phase one put the Sniper's drops on `/restocks` as a plain list with three buttons, hidden
under the restock alert box. A board people come back to needs its own page, a score, and an order that votes change.

**Now:** `/drops` is the board (`lib/drop-board.ts` pure and tested, `lib/drop-board-data.ts` builds the rows,
`components/DropBoard.tsx` draws them): the newest 60 drops as cards with a score between two arrows, the product
photo, the posted price, the store, and what OUR latest import says about it (still that price, a different price now,
or sold out). `/drops/<id>` is one drop's page with a share button: the link to paste in a group chat. Decisions:

- **Votes now order one thing: the board's "Hot" tab.** This reverses phase one's "votes order nothing" for the board
  only. Score over age (`heat`), sold-out and flagged-gone drops under every live one. Hot is worked out when the tab is
  picked, so a vote never moves the card under a thumb. No price, store row, badge, feed, alert or Sniper post reads a
  vote (`tests/drop-board.test.ts`).
- **Stock is our read, not the crowd's.** Each card's state comes from the latest import (`dropState`); visitors' "Gone?"
  flags add "N visitors say it has gone" from three flags (`GONE_FLAGS`) and sink the card in Hot, nothing more.
- **"N% under market" only for a US store's price and only from 5%** (`underMarket`): TCGplayer's market price is in US
  dollars and nothing is converted; a point under is noise.
- **A tap shows at once** and is undone with a line of text if the service refuses it. The same `dv_mine` key as
  `DropVotes`, so a vote on `/restocks` shows on the board. Still no sign-in, nothing typed, no prompt.
- **Cost:** `/drops` is one static copy per release; `/drops/<id>` is `force-dynamic` behind the CDN for a day
  (`CDN_PAGES`), never ISR, noindex and out of the sitemap because a drop leaves the log after 14 days; an id the log no
  longer holds redirects to the board, so a shared link never 404s. `/drops` joins the sitemap once it has a drop.
  No new function, no new request beyond phase one's single tally read.
- **Not in the Deals menu yet** (five at most, owner's UX review): the board is linked from `/restocks` and lights the
  phone bar's Deals tab. Give it a menu place when it has earned one.

**Not done, on purpose:** comments and member-posted deals. Both need accounts and moderation the owner is not there to
do; they follow once the votes show people use the board. Measure with phase one's events plus `drop_sort`.

## 2026-11-26: AI shadow match runs as a half-price batch, and Haiku 5.5 is trialled beside Sonnet

Claude Haiku 5.5 costs US$0.10 / US$0.50 per million tokens, a twentieth of Sonnet 5.5 (US$2 / US$10), and Message
Batches halve either. `ai-shadow-match.yml` takes `batch` (one Message Batch per run, admitted only while a cautious cost
estimate fits `max_usd`; cancelled after 45 minutes, unanswered titles asked next run; a failed batch fails the run and
counts its reserve as spent) and `model` (Sonnet 5.5 or Haiku 5.5 only). Sonnet stays the live model: only it writes
`cache.json`, the file `pickByAi` reads. Haiku is a TRIAL: it writes `cache-claude-haiku-5-5.json` and a summary whose
`vsReference` counts agreement with Sonnet on the same titles, and a trial never publishes without the live cache on the
branch. Haiku goes live only if it agrees with Sonnet's guarded matches as well as Sonnet's own 99.5% pilot precision
(scripts/ai-title-pilot.ts); a wrong match is worse than none.

## 2026-11-26: The collection app: single cards, what I paid, import, and an installable app

Owner, 2026-11-26: "can we launch like Collectr … something better … you don't need to install an app, you can use it on the
website, on your phone". My collection (the sealed stash tracker, entry above) becomes the app:

- **Single cards of every game.** This site still prices sealed only; a card in a collection is valued in the browser from TCG
  Singles DB's open card API (tcgsinglesdb.com/api/open, its DECISIONS.md the same day): TCGplayer's market price in US$ for the
  printing the member owns, labelled as such and never converted. A card is an ordinary vault item with the id
  `card:<game>:<set>:<tcgplayer id>:<printing>` (lib/card-collection.ts), market US, so it syncs, backs up, shares and gets the
  weekly email through the same code. Its row links to TCGplayer and an eBay search through /go (tagged); no card page, file or
  function is added here. The value chart includes a card only when held in the printing Singles DB's history follows (the
  dearest); others are left out, not estimated.
- **What I paid.** `addedCents` stays the one cost field (the account stores it as `a`): it starts as the price on the day an
  item is added and the member can change it; the change line reads "against what you paid". A cost edited on one device wins a
  sync like a quantity does (three-way, lib/vault-sync.ts).
- **Import.** A CSV from Collectr, the TCGplayer app, ManaBox or any sheet: a row becomes a card only when its set name lands on
  exactly one set and its number (or exact name) on exactly one card with the names agreeing; a bracketed qualifier ("Black Dot
  Error") must be in the sheet's name to count. Graded rows (no graded prices), sealed rows and every miss are listed back with
  the reason. Nothing is added before the member says so. Collectr's export columns are not published where we could read them,
  so the reader takes the usual header names and says which columns it needs.
- **Installable, offline.** The manifest opens on /collection (PNG icons, maskable, shortcuts); `public/sw.js`, registered from
  /collection only, keeps the last copy of that page, its build files and /prices.json and Singles DB set files for offline use,
  and passes every other request straight through (no push, no sync, no caching of other pages). "Add to home screen" is an
  in-page card, the visit's one prompt (`claimPromptSlot("app-install")`), shown only with something in the collection, on a
  browser that can install, and silent 30 days after a close. A failed sync request offline is now an "offline" answer, not an
  uncaught error.
- Signing in still opens My collection (owner, 2026-11-19); the cheapest price is never behind Premium.

## 2026-11-26: My collection: try first, sign in to sync

Owner, 26 Nov (decision card "Let people try My collection before signing in?": "Yes, try first, sign in to sync"), reversing
2026-11-19's "you can only use my collection if you are signed in". Collectr makes you install an app before you start; a sign-in
wall is the same hurdle, and the collection app's pitch is no friction. Signed out, `/collection` and "I own this" work at once and
keep the list in this browser (`lib/vault.ts`, as it always was underneath); one quiet line on the page (`GuestNote`) says so and
links sign-in, never a pop-up or a second prompt. Signing in merges the browser's list into the account: the first sync has an empty
base, so it is a union and nothing is lost (`lib/vault-sync.ts`). The weekly email and Premium history stay account-only.
`tests/card-collection.test.ts` pins that neither page sends a signed-out visitor to sign-in.

## 2026-11-26: Sealed Sniper drops lead with one real price gap through the TCGplayer sale

The Cluely growth study (move 1, strategy/cluely-2026-11-26) wants every Discord and Telegram drop to lead with one live,
surprising number. Until `PRICE_GAP_UNTIL` (1 Dec 04:00 UTC, the end of TCGplayer's sale) each drop opens with the biggest
spread among the products it posts: "<product> ranges $low to $high across n <market> stores today. Same product." The low
is the price just checked at the store; the high is the dearest in-stock independent store in the same market in today's
data (what the product page shows). A spread needs 3+ stores, the high 15%+ and 10+ above the low, and no store cheaper
than the one posted; otherwise no hook (never a made-up or converted number, and the dear store is never named). Every
product link in the drop is tagged `utm_campaign=price-gap` while it runs, so its clicks read apart from `sealed-sniper`.
Game-room copies (TCGEmpire discord-publish.ts) carry the embeds only, so the hook stays in #sealed-sniper and Telegram.
## 2026-11-26 — Member rewards on the account page

Owner (26 Nov): "we really, really need a loyalty system ... on all of our Empire websites", one that never runs at a loss. The
shared account service keeps one points balance (RiftCompare `lib/loyalty.ts`, `/api/loyalty`, DECISIONS there, "Compounding daily
streaks, and member rewards"); this site draws it in its own name on the account page (`components/account/MemberRewards.tsx`),
posting the member's token as every other account call does. A daily check-in is 1 point on day 1 of a streak, one more each day in
a row, up to 10 a day; points buy 7 days of Premium (300 points, once a month, never for paying subscribers). It loads after render,
opens nothing by itself and shows on no other page (one prompt a visit at most). Points have no cash value and never change giveaway
entries.

## 2026-11-26: Foreign words in a shop's own language, and single-card codes, refuse a crawl listing

The Haiku 5.5 shadow trial (strategy/claude-capabilities-log.md, 26 Nov) hand-read 25 listings the guards passed: three
Japanese boxes titled in Dutch, French and German ("Japans", "japonais", "Japanisch") and two singles from a starter deck
or mastery pack ("(ST02-002)", "(MPW088)") would have been placed on English sealed products. `isForeign` now also reads
the European words for Japanese, Korean and Chinese (`FOREIGN_NAMED`; it applies to every path, Amazon's included), and
`namesCardCode` refuses a title or raw handle carrying a single card's code (letters and digits, hyphen, three digits;
"LOB-EN001"; "BLC-1-001"; a bracketed "(MPW088)") in the id, title and AI picks and in the shadow guard. Set and deck
codes ("OP-09", "OP09", "[ST-02]", "UE25BT", "SV10") are not card codes. No catalogue name matches either pattern. An id
TCGplayer's own photo proves is still taken, since a promo collection may name its card. Rules only refuse. The Haiku
re-trial (both models on the same candidates, 50 graded) comes after the next crawl reads with these rules.

## 2026-11-26 — Deal board: the banner and the shares lead with one price gap

**Asked:** the COO's Cluely study, move 1: every surface that is shared leads with ONE real, surprising number, tracked
with `utm_campaign=price-gap`.

**Now:** `/drops` opens with today's widest gap between stores for a product on the board ("X ranges $A to $B across N US
stores today. Same sealed product."), with the difference as the big figure, a link to that product's stores and a share
button. A drop's own share text leads with its product's gap, then says where the low end is. The gap is
`lib/share.ts` `bragGap` (in-stock STORES in one market, never eBay, TCGplayer or Amazon, never converted) through
`storeGap`; under 5% of the dearest price (`GAP_MIN_PCT`) nothing is said, and with no gap the banner is absent and the
share falls back to the drop's own line. US first, then the widest in money (`pickGap`). Both share links carry
`utm_campaign=price-gap` beside the usual `utm_source=share&utm_medium=drop`. No word about any store beyond its price.
`tests/drop-board.test.ts`.

## 2026-11-27 — Trustpilot domain verified; review link on About and How we compare

tcgprices.app was verified on Trustpilot through the meta tag above (26 Nov, Bill's account). A plain text link
"Review us on Trustpilot" (trustpilot.com/review/tcgprices.app) now sits at the foot of /about and /methodology only.
No widget, no script, no stars on product or home pages, no prompt (UX guard). We never filter or ask only happy
buyers for reviews.
## 2026-11-27: The Empire design system replaces the 2050 layer's effects

A visitor wrote to Compare Empire asking us to "hire a graphic designer so it wasn't giving claudeslop", and the owner asked
for a design agent to lift every site. The tells were ours: a glow and a perspective grid behind a centred hero, a pill above
the headline, gradient words and wordmark, a spinning ring of light round the search, glass tiles with a pointer spotlight, a
breathing gradient button, a pulsing dot. The `empire-ds` block at the end of `globals.css` (the same block on Dex and MTG;
rules in the project's `design-system/README.md`) takes those off and sets a price guide's type and rules: the brand
colour solid, a left-aligned masthead hero from 640px (centred on phones), a hairline between sections, 10px radius on cards,
inputs and buttons and 6px on badges, hover as a firmer edge. CSS only: no markup, words, order, URL or heading changes. The
paintings behind the hero (owner, 2026-11-14) and the Santa hat stay.

## 2026-11-26: Embed visits and the /data page are now counted (traffic plan rows 5 and 6)

The 26 Nov check could not score "+200 visits from embeds" because nothing counted them. Every widget already links back with
`utm_source=embed` (`utm_medium` = widget, daily or index; the index widget lands on /data). `EmbedArrival` sends one Vercel Web
Analytics event, `embed_visit { medium, page }`, once per browser tab, the same way `share_visit` works: no id, no referrer, no
address stored. Read it in Vercel → Analytics → Events; /data's own visits are in Pages. Returning visitors were already counted
by `return_visit` (ReturnBeacon). Not counted: how often a widget LOADS on someone else's page (it is a cached script-free
document, so no function runs); only clicks through to us are. `tests/embed-arrival.test.ts`.

## 2026-11-27: A release event, tournament or advance-deck title never lands on the set's plain pack or case

A self-test of the crawl's matcher (each sealed product's own TCGplayer name read as a shop title, 26 Nov catalogue) put 21
products on ANOTHER product: every Union Arena, One Piece, Fusion World and Digimon "Release Event Pack" on that set's plain
"Booster Pack" (the event pack's set is "<Set> Release Event Cards", so a title without "cards" missed its own set and the plain
pack won with only a small penalty), OP's "3rd Anniversary Tournament" packs on the Carrying On His Will pack, Bleach's "Advance
Deck Display Case" on the booster box case, and a Secret Lair bundle on "The Hobbit - Bundle". A shop's event pack at US$8
sits inside the 40-250% band of a US$5 pack, so pickByTitle and the sisters' store pass would have shown it as that pack's price.
The Amazon matcher's kind words (`OTHER_KIND`, 2026-11-14) now live in `match.ts` and `matchSealed` itself applies them, with
"anniversary tournament", "advance deck" and "secret lair" added: a title naming such a kind only matches a product whose
name, or whose set's name, names it too. A kind is its words side by side and in order ("Booster Box (24 Pack) + Promo" is
no promo pack), and "advanced" reads as "advance" (TCGplayer's "Advance Deck" is the set's "Advanced Deck"). It only refuses.
After: 0 wrong of 4,570 (was 21), and every product still matches its own TCGplayer name; real shop spellings were not
available here, so read crawl takenByLine ua/op/fw/dg after the next import.
`tests/match.test.ts`.

## 2026-11-27 — Empire design language v2, "Ledger"

Bill (2026-11-27): rework the sites so they look state of the art and expert-designed, not vibe-coded or AI slop. The v1
pass (empire-ds, the day before) took the template tells off; v2 gives the site a point of view, a price ledger:

- One family: Geist for words, Geist Mono for every figure (prices, counts, badges, table heads, the game ticker). Bundled
  variable fonts, `display: optional` as before; Bricolage Grotesque and Inter are gone.
- Colour: near-black with neutral greys in dark (no blue cast), warm paper in light; the brand blue only where you act.
  The dark tokens moved, so `tests/contrast.test.ts` pins the new surface and green.
- Product photos sit on one paper plate (multiply blend, so a white JPEG's box reads as the plate); the price is the
  largest type on a card; the "% under median" badge is a mono label.
- Price tables: mono right-aligned figures, uppercase mono heads, hairline rows with a hover tint. The "View deal"
  buttons stay solid (Cyber Weekend, and the A/B reads frozen to 2 Dec); every row's is the same (owner 2026-11-14).
- Header: ghost Premium (gold star only) and a solid ink Sign in, instead of a gradient amber pill and a filled blue one.
- The hero keeps its words, search and ways in (minimal look); its figures become a mono ledger line, the game marquee a
  mono ticker, and nothing blurs, rises or draws itself in on scroll any more.

CSS, fonts and one test only: no word, order, URL, heading, ranking or link changed. The canonical rules live in the
project's design-system/README.md for the other sites.

## 2026-11-27 — Black Friday mode for one day (owner)

Owner, 27 Nov: "for one day, have the site turn into Black Friday mode … advertising way more about products and links". For
Black Friday in every time zone (00:00 UTC 27 Nov to 10:00 UTC 28 Nov, `lib/bf-mode.ts`) the promo line under the header becomes
one bold Black Friday bar: the Black Friday deals page, and a labelled TCGplayer sale link (/go from=bf_mode). Same
place as the line, in the server HTML, never a pop-up, fixed or floating; ✕ hides it for the visit. The browser re-reads the
clock, so a cached page reverts on time with no build; the files can go after Cyber Monday.

## 2026-11-27 — Penny, the mascot who suggests a first search

Owner, 27 Nov: "cute little things that are smiling, welcoming, inviting … a little mascot saying, hey, search this term
here … people really like being told what to do". Penny, a smiling ginger cat who waves (our own flat SVG, no game or
character art), sits under the home page's search with "New here? Search your first item. Try one of these:" and three
example searches for this game. A tap types the example into the search box and runs it (a plain GET form is sent).
`components/MascotGuide.tsx` is the same file on every card site; only the examples differ.

- Inline in the hero, server-rendered, no layout shift. Never a pop-up, an overlay or a second prompt (one prompt per visit).
- One short wave on load and on hover, none under reduced motion. Neutral bubble that reads on dark and light.
- The h1, title, meta, URLs and order of the page are unchanged; the hero gains one line of text and three buttons.

## 2026-11-27 — Black Friday mode runs to the end of TCGplayer's sale (owner)

The owner asked the same day for "a lot more effort this weekend into Black Friday and Cyber Monday … capture this
opportunity with TCG Player", so the bar (`lib/bf-mode.ts`, `BfModeBar`) no longer stops at 10:00 UTC on 28 Nov: it runs
until 04:00 UTC on 1 Dec, when TCGplayer's sale ends (11PM 30 Nov New York). Its label follows the weekend (Black Friday,
Cyber Weekend from 28 Nov 10:00 UTC, Cyber Monday from 30 Nov 05:00 UTC), and on Cyber Monday it links the Cyber Monday page.
Same place, same ✕, no pop-up; it still switches itself off with no build. Delete the files after the sale.

## 2026-11-27 — "Sale: 10% store credit" on the TCGplayer row while its sale runs (owner)

The first hourly read of Black Friday (27 Nov, 00:00 to 12:00 UTC) had buy clickers up 48% across the card sites, but TCGplayer
was only 9 to 20% of them, and the owner asked to "capture this opportunity with TCG Player". So TCGplayer's own row in every
product price table carries a small chip saying what its sale is (`TcgSaleChip`, 9AM 27 Nov to 11PM 30 Nov New York time,
`lib/bf-mode.ts`). It is drawn only in the browser after the clock is read, so cached HTML never shows it outside the sale. It
ranks nothing and marks no row the cheapest. Delete it with the bar after the sale.
Released at 12:28 UTC on 27 Nov once the 8-hour gate opened (the 12:13 merge was two minutes early).

## 2026-11-27: Godzilla's "Booster Set 4: " is a code, not words every title needs

TCGplayer names every Godzilla Card Game set "Booster Set N: <name>" ("Booster Set 4: Endless Wars"), while its own product
names and shop titles say "Endless Wars Booster Box". The set's words are words every title must carry, so 12 of 17 Godzilla
products could not even match their own TCGplayer name (a self-test over the 26 Nov catalogue), and no shop title either.
A game now lists its numbered set phrases (`GameLine.numberedSets`, off by default; Godzilla: "Booster Set"), and under
`stripSetCodes` (crawl and Amazon indexes, as the release codes since #194) `splitSetCode` reads "Booster Set 4: " as the
code "BOOSTER SET 4". A title that spells "Booster Set 3" / "#3" / "No. 3" names that set, so another set's number is still
refused, and a number no set has refuses too (as the number word did before). "Starter Deck 23: " stays part of the name.
Self-test: Godzilla 5 -> 13 of 17 (the rest are promotion packs), 0 wrong of 4,574 across every game. Side effect to watch:
Godzilla titles now reach the matcher, so pickId's "matcher-disagrees" can refuse an id listing whose title reads as a
sibling product; read crawl refusals for gz after the next import.

## 2026-11-26: TCG Prices' launch draw (/giveaway) and home-screen points

Owner's tap, 26 Nov ("Run a TCG Prices launch draw for home-screen installs?": "Yes, one pack, closes 14 Dec"). `/giveaway` is MTG
Compare's giveaway page and panel ported (`components/giveaway/`, `lib/giveaway.ts`), run by RiftCompare's draw like the other five
(TCGEmpire "tcgprices-app-launch-2026-12": one Delta Reign booster pack, closes 14 Dec 23:59 Sydney, drawn 15 Dec). The one
addition: 25 points for the first 500 entrants who open My collection from a home-screen icon, signed in, once each. `/collection`
asks for them itself (`VaultAppPoints.tsx`) only in display-mode standalone, as this visit's one prompt; closing or claiming keeps it
away on that device. The install card never shows inside the app, so the two never meet. The page is ad-free like every giveaway page.

## 2026-11-27 — TCGplayer's sale card, once a visit, to the end of its sale (owner)

The owner asked for "a pop-up on every single website" for TCGplayer's Cyber Weekend sale, naming the 10% store credit and
"some items to get started". `TcgSalePopup.tsx` (drawn by `HolidayStrip.tsx` beside the Black Friday bar) is a small labelled
Ad card in the corner, or a short sheet along the bottom on a phone: no backdrop, nothing blocked, ✕ or Escape closes it for
good. It opens only while the sale runs (`tcgSaleOn`, 14:00 UTC 27 Nov to 04:00 UTC 1 Dec), nine seconds into a page, never
while a text field has focus or a key was pressed in the last five seconds, and only when it can take the visit's one prompt
slot. Its three links are this site's own tagged TCGplayer searches; no eBay and no Amazon (pop-ups are TCGplayer only). It
is off by itself when the sale ends. Not on Compare Empire, KaeYoung or ScentCompare: TCGplayer sells nothing they compare.

## 2026-11-27 — The rating card no longer asks on its own

Owner, 27 Nov: "make sure that users have a good experience … not too many pop-ups … the feedback pop-up on Rift Compare
can be taken down a little because we already have enough feedback". The rate-us corner card never opens by itself any
more (`AUTO_ASK = false`); a "Rate us" link still opens it. During Cyber Weekend the visit's one prompt goes to the sale card.

Released at 20:35 UTC: TCGplayer's sale chip and sale card, owner asked for urgent releases.

## 2026-11-28 — "Starter Deck N:" is a numbered set phrase too (Digimon, Gundam, Fusion World, CookieRun, Battle Spirits)

TCGplayer names starter-deck sets "Starter Deck 25: Rubeusdramon" and "Starter Deck 11: Aquatic Assault", while its own
product names and shop titles say "Rubeusdramon Starter Deck" or "Starter Deck: Aquatic Assault": the set number was a word
every title needed, so only a title carrying the right [ST-25] code could land. Godzilla's "Booster Set N:" option
(`GameLine.numberedSets`, 2026-11-27) now also holds "Starter Deck" for dg, gun, fw, cr and bss. Matching each sealed
product's own TCGplayer name through the crawl index (28 Nov catalogue): Digimon 89 -> 113 of 121, Gundam 67 -> 75 of 86,
CookieRun 18 -> 19, Fusion World and Battle Spirits unchanged, 0 landing on another product in any game. A title naming
another starter deck's number, or a number no set has, is refused as before. Among the products it frees are the Digimon
ST-25 and ST-26 decks and displays, which had no store row.

Three guards came with it (review, 28 Nov), all refusals only. A title's set code is checked against the set names WITH
their number (`codeSetName`), so "Starter Deck 2 Vegeta …" can never take deck 8's "Vegeta (Mini) Super Saiyan 3", whose
name holds every word of deck 2's once the number is off. A number followed by pack, pk, pcs, ct, count, x, deck(s) or
box ("Starter Deck 6 Pack") is a count, not a set number. And a product whose name says "Bonus Pack" (Gundam's promo
"Starter Deck: Heroic Beginnings Bonus Pack", typed as a starter deck) is only a title that says it too (`OWN_KIND` in
`kindAgrees`), since its six name words let a deck title missing one word land on it. The option also feeds the Amazon
matcher (`amazon-match.ts`): "Beatbreak Starter Deck" now finds the ST-23 deck there, and another deck's number refuses.

## 2026-11-28 — The offer calendar: the sale bar and card keep running after Cyber Weekend

The owner, 28 Nov: the Cyber Weekend bar and TCGplayer's sale card brought a record day of TCGplayer earnings, so "keep the
banners going and the pop-ups going" after the sale. From the end of TCGplayer's sale (`BF_MODE.end`, 04:00 UTC 1 Dec) the same
bar, and on the card sites the same card, carry `lib/offer-calendar.ts`: the season in New York time (Christmas from 1 Dec, last
orders from 14 Dec, after Christmas from 26 Dec, the new year 1-7 Jan, everyday deals the rest of the year), a site's own dated
event when it names one, our own page for each, and only a partner offer its own help pages state as standing (TCGplayer: free US
shipping on Direct orders over $50, help.tcgplayer.com "Buying from TCGplayer Direct", read 28 Nov). Never an invented discount,
code, credit or countdown (`tests/offer-calendar.test.ts`). The card keeps its rules: once a visit, the visit's one prompt slot,
never while typing; after the sale its ✕ keeps it away for 7 days instead of for good. Both re-read the clock in the browser, so the
switch needs no build. Change a partner line only after reading its page again.


## 2026-11-28 — Archivo and IBM Plex Mono replace Geist

Owner, 28 Nov: "my only issue of TCG prices is it looks extremely vibe coded … maybe it's the font". Geist is Vercel's own face and
ships with every Next.js template, so it reads as a default. Words are now Archivo (Omnibus-Type, OFL), a sturdy grotesque cut for
print and shop signage: headings a little wide (`font-stretch` 106%, the hero 112% at weight 800), body at its normal width. Every
figure is IBM Plex Mono, keeping the ledger idea. Both are bundled in `src/app/fonts` with their licences, preloaded with
`display: optional` as before, so no request goes to a font host and nothing shifts. The logo is changing too: six options went to
the owner (`/mnt/project-files/design-system/tcgprices-logo-options-2026-11-28/`), and the one he picks replaces the gradient card mark.

## 2026-11-28 — The hand-of-cards logo, and the home page as a shop window

Owner, 28 Nov, after seeing six logo options: "I think I like option 5 the best … if it looks similar to the TCG player logo, then
that'll be really good … I like the different colors … maybe like we can have like a price symbol, that's very subtle". And: "the
site itself … should look more like a store, similar to how TCG Player structures their homepage" (with a screenshot of it).

- **Logo.** Three flat cards fanned like a hand, red and yellow behind a blue one, one dark outline and a white cut line so it reads on
  a dark page too, and a small price tag in the front card's window. It shares TCGplayer's spirit (bright fanned cards) but none of its
  drawing: outlined sticker cards, three of them, a tag where theirs has a bolt. Wordmark: "TCG PRICES" in Archivo 800, a little wide,
  "TCG" in the brand blue. The favicon, app icons and share image are redrawn from the same SVG; the brand colour moves from indigo to
  the logo's blue (`#2457e0`). The Chrome extension's icons are left for its next store upload.
- **Home page.** It reverses the minimal look of 2026-11-13 ("never a product in the hero"): the owner now wants a store. The order
  is a banner hero (headline, search, Penny; today's three most-opened products beside them from lg up), two feature banners (the
  release on pre-order, today's deals), rows of products (best sellers first, as the owner set on 2026-11-20, then booster boxes,
  pre-orders, deals, the newest set), every game, the one ad block, the guides folded and the questions. The tabs and the game
  ticker are gone; the region row left the hero (the header's region button does it). The h1, title, description and JSON-LD are
  unchanged. Ads stay out of the hero; one prompt per visit still holds.
- **Game bar.** A dark row of the games people shop most under the header on every page from md up, then "All N games"; on a phone the
  home page shows the same games as one sideways row of chips under the hero.
- **Light by default.** `SITE.theme.defaultMode` is "light" (it was dark since 2026-11-14): a shop reads light. A visitor who chose
  dark keeps it; the toggle stays in the header.
## 2026-11-28 — Quick answers on every game hub, written from the day's prices

Owner, 28 Nov: "put a lot more effort and energy into TCG Prices … SEO … it could be one of the top sites, it covers all the
TCGs." Search Console (90 days to 25 Nov, 615 queries) shows the game hubs for "<game> prices", "<game> booster box", "how much is a
<game> booster box" and "<game> booster box msrp" (Yu-Gi-Oh! position 3.8, Cyberpunk 3.8, Digimon 2.1, Godzilla 12.2, Union Arena
47, Lorcana 30.8) with almost no clicks: the page had tiles and a table but no sentence that answers the question.

Each `/games/<game>` now ends with "<game> quick answers" (`lib/game-answers.ts`, FAQPage JSON-LD of the same text): how much a
booster box costs (the US in-stock store range today and the newest box against TCGplayer's market), the newest set and the next
one's date, and where to buy (how many stores list the game, and the three US stores with the most in stock). Rules: never an
MSRP, a pack count or a price we do not hold; a store price is `usStoreLow` (in stock, US dollars, never TCGplayer, eBay, Amazon or
a pre-order); "these are what stores charge today, not a list price" answers the MSRP searches honestly; a question the day's data
cannot answer is left out. `tests/game-answers.test.ts`. Read the game hubs' clicks again on 9 Dec beside the other SEO reads.

## 2026-11-28 — Store pages and the "Find us on TCG Prices" link

Owner, 28 Nov: "really increase our authority for TCG Prices". Search Console and our own checks find no outside site linking to
tcgprices.app, while it lists 1,362 stores. Each store now has a page, `/stores/<key>` (its key from `stores.json`, which never
changes): its in-stock sealed products today by game, how many it sells for the lowest in-stock price among the stores of its own
market (`lib/store-pages.ts`: its own currency only, never TCGplayer, eBay, Amazon or a pre-order; a store alone in its market or
tied is nobody's lowest), up to 12 of those products, and a plain link it can paste on its own site
(`<a href="https://tcgprices.app/stores/<key>">Find us on TCG Prices</a>`). The fact is stated on the store's own page only;
price tables still mark no row the cheapest. A store is listed whether it links or not. The /stores list now links each name to
its page (the page links out to the store). A page is indexed and in the sitemap only with 100 or more products in stock (194
stores on 28 Nov; 668 at 25 was too many new URLs for a two-week-old domain); the rest are noindex, follow. CDN-cached like
the other data pages (`CDN_PAGES`). The backlink thread hands this link to stores in its asks. `tests/store-pages.test.ts`.

Also on 28 Nov: each game's product-type page (`/games/<game>/<type>`: booster boxes, packs, starter decks, troves…) gets the
same kind of answer for its own type ("How much is a Gundam starter deck?", `typeAnswer`), under its grid, with FAQPage JSON-LD.
Search Console shows those pages for "digimon packs", "riftbound deck prices" and "how much is a pokemon booster pack".

## 2026-11-28: Set series names and plural set words in the crawl matcher

A crawl title must carry every word of its product's set name (`matchSealed`). Read each sealed product's own TCGplayer name
as a shop title through the crawl index (28 Nov catalogue) and three set-name shapes stopped products matching even their own
name, so no shop title could either:

- A series in front of the set: every Elestrals set is "Divine Champions: Snowshade", UniVersus' main sets "UniVersus: My Hero
  Academia: Girl Power"; product names and shop titles leave the series out. `GameLine.seriesSets` (ele "Divine Champions", uvs
  "UniVersus") drops it in `splitSetCode`, never as a code: a title that names it is no different from one that does not.
- A plural set word: "Mortal Ambition Starter Decks", "Distorted Reflections", "Challenger Decks", "SVM: Generations Start
  Decks", "FAIRY TAIL 100 YEARS QUEST" against "... Starter Deck - Jin", "Distorted Reflection ...", "Challenger Deck 2021: ...".
  A set name word of five letters or more ending in a single s is met by its singular. The other way round, a product name word
  is met by its plural only when that plural is a word of its own set ("Distorted Reflections" in a title, "Reflection" in the
  product name), never for a word that counts (deck, pack, box, bundle, display, case…: "Starter Decks" is several). Other
  product name words stay exact. `namesSet` (pickId's "the title names its set") reads set words the same way.
- CookieRun's "Starter Deck Assortment 1" is all phrase and number: `numberedSets` cr adds "Starter Deck Assortment", and a set
  name that is the phrase and its number alone leaves no name words, only the code (a title naming assortment 2 refuses).

Self-test: Elestrals 20 -> 42 of 42, UniVersus 52 -> 64 of 76 (the rest are Challenger Series decks whose set sub-name the
product never repeats), Grand Archive 45 -> 60 of 64, CookieRun 19 -> 27 of 33; also Magic 701 -> 728 and Pokémon Japan
104 -> 109 (sister games, used by the Amazon matcher). 0 products land on another product, with the product name alone or set
name plus product name (4,588 products). Rules elsewhere unchanged: type, kind, edition, multi, codes and the 0.99 name bar
still refuse. Like #194, #221 and #225, this widens what `pickByTitle` takes (owner's yes for title picks at every crawled shop,
2026-11-16) only where a product could not match its own name; a set name left with no words ("Starter Deck Assortment 1")
asks nothing of a title, as any numbered set's code may be left out. `tests/crawl.test.ts`.

## 2026-11-29: a labelled estimate on the eBay search row, never on Amazon

The owner asked for a number on every row that had none. This site claims no eBay price and has no keyset, so the eBay search
row now shows OUR estimate of the typical price (`lib/estimate.ts`): the median of two or more in-stock stores' prices (one per store) in the
market's own currency (never eBay, TCGplayer, Amazon, pre-orders or converted prices), rounded to a whole unit and held between
the cheapest and dearest store, labelled "Estimate · not eBay's price". Fewer than two stores: "See prices" as before. It is
computed at render from the rows already on the page (so it is in the cached HTML) and never written to `data/`, so `no-ebay-prices` still holds. The
owner chose (decision card, 2026-11-29) to keep the Amazon row free of any number that is not Amazon's own API price:
Amazon's Associates Program Policies, 2(b), April 2026. `tests/estimate.test.ts`.

## 2026-11-29 — European shops' words for the box, the pack and 1st Edition (own crawl)

Ported from YGO Compare and Gundam Compare's same-day fix, for the titles our own crawl reads (`pickByTitle`, the gap
games). `sealedTitle` in `lib/import/match.ts` spells out "Display" (no box word) as the booster box, a lone "Booster"
as one pack and "1. Auflage" / "1a Edizione" / "1.Edition" as 1st Edition, and `matchSealed` tries it ONLY when the
title as written matched nothing. The edition words count only beside an English marker, and a bare upper-case
DE/FR/IT/ES/PT refuses. `isForeign` now also reads a bracketed "(DE)", "[FR]" (`FOREIGN_TAG`): inside FOREIGN's
`\b…\b` those never matched after a space. Both can only find what a title already names, or refuse.

## 2026-11-29: tcgprices.app/ig, the link in bio of @tcgprices.app (owner)

Bill turned the @riftcompare Instagram into one account for every card game (DexCompare and MTG Compare are the biggest
sites, and he wants one profile, not one per site), renamed @tcgprices.app. Its daily reel ends on "Link in bio", and the
bio link is /ig: the season's deals first (`dealsLink`, by the Sydney date), pre-orders, movers, the giveaway until it
closes, then six game hubs. Every link stays on tcgprices.app (two-sides rule: one link to another site of ours per page,
the footer's) and carries `utm_source=instagram&utm_medium=social&utm_campaign=bio&utm_content=<slot>`. Noindex, no data
read, no price. `tests/instagram-bio.test.ts`.

## 2026-11-29: A display of decks is a deck display, wherever its name puts the word

TCGplayer names most deck displays "Starter Deck 37: The Desert Princess and the Pirates Display", "Champion Deck (Vex)
Display", "Trial Deck+ Display": the deck's own name sits between "deck" and "display". `sealedTypeOf` only knew
"deck display" side by side, so these fell to its `\bdisplay\b` rule and were typed booster boxes: 75 products (One
Piece 33, Gundam 14, Fusion World 8, Riftbound 8, Weiss 5, UniVersus 5, CookieRun 2). The game hubs' cheapest One
Piece, Gundam, Fusion World and Riftbound "booster box" was a starter deck display, the popular-box rows and box counts
carried them, and a shop's "Starter Deck 11 Display" title (typed Deck Display) was refused against its own id as
another kind. Now a name with "deck(s)" before "display" and no "booster" is a Deck Display, a headline type in the
same 36-month focus window as a booster box, so no page leaves the catalogue. Slugs are kept by product id, so no URL
changes. Checked on the 28 Nov catalogue: exactly those 75 move, nothing else (`tests/sealed-type.test.ts`). A shop
title that also names a bundle, tin or collection keeps that kind. "Deck Display" joins `SEALED_ORDER` (its own
`/sealed/deck-display` and game type hubs, so the moved products stay listed) and the home shelf fill (whose old
"Starter Deck Display" entry matched no type). It stays out of the Amazon search types and the Sealed Sniper, as the
products already typed Deck Display were.

## 2026-11-29: Google Shopping feeds are a store source (Bangerpack first)

Three shops sent a Google Merchant feed instead of being on Shopify (Bangerpack, Besser Appliances, iTelico), and
Topaz Cards sits behind Squarespace's block, so a feed would unblock it too. `lib/import/feed.ts` reads a feed
(RSS `g:` or Atom) into the crawl's own `CrawlListing`, so everything after it is unchanged: `pickByTitle` (strict
matcher, 40-250% of TCGplayer's market), the vetting, the 72-hour carry (`data/crawl/feeds.json` shops are listed as own
stores in `mergeOwnCrawl`), the store key and the funnel. The reader only refuses: the price must carry the market's
currency (Bangerpack's feed is EUR, market EU; never converted, a feed in another currency is refused whole), new
condition only, a listing's link must be https on the shop's own host (a feed cannot send a visitor elsewhere), a sale
price only inside its effective dates, one game by the lines' crawl words (none or two is no listing). Polite: one feed
request a run (plus robots.txt of the feed's host) through `StoreSession`, our User-Agent, a 403/429 or challenge stops
it, nothing is worked around. Links are the shop's own (no affiliate tag); the backlink rule stays with listing intake.
Off-niche feeds (Besser Appliances) are not added. The "Feed shops" ops check is amber until a feed has been read,
red when none was read in 54 hours. Bangerpack's `base` (bangerpack.com) was inferred from its CDN host. To add a
shop: one entry in `data/crawl/feeds.json`. `tests/feed.test.ts`.

## 2026-11-30: LAST CHANCE on TCGplayer's final day (owner: "make it bright and flashy, very urgent")

Cyber Monday in Sydney (owner, 2026-11-30): "a pop-up on all our websites … last day to get 10% store credit for every TCG player
purchase … moving … last chance, last chance". From 2026-11-29T20:00Z (`BF_MODE.lastChance`) to the sale's end (04:00Z 1 Dec) the
existing TCGplayer card (`TcgSalePopup`) turns into the LAST CHANCE card: a red scrolling "LAST CHANCE" marquee, a flashing border, a
"Sale ends in 31h 05m 09s" countdown that ticks off the real clock and removes the card at zero, and TCGplayer's own two or three
tagged links. The bar's chip flashes LAST CHANCE on the sites that carry the sale link. Facts claimed are only TCGplayer's own (10% store
credit, 11PM New York time on 30 Nov, from its Impact affiliate email of 17 Nov and its banners). It keeps every UX rule: once a visit
(the same prompt slot), never while the visitor is typing (opens 5 s in rather than 9), no backdrop, nothing moved, no eBay or Amazon
link, affiliate tags untouched, `prefers-reduced-motion` stops the movement. One deliberate exception to "closed for good": the earlier
✕ does not keep THIS card away, because the final push is a new message; its own ✕ keeps it away for six hours. The offer calendar
takes over after the sale as before. The files can lose the last-chance code after 1 Dec. `tests/bf-mode.test.ts`.

## 2026-11-30: LAST CHANCE on TCGplayer's final day (owner: "make it bright and flashy, very urgent")

Cyber Monday in Sydney (owner, 2026-11-30): "a pop-up on all our websites … last day to get 10% store credit for every TCG player
purchase … moving … last chance, last chance". From 2026-11-29T20:00Z (`BF_MODE.lastChance`) to the sale's end (04:00Z 1 Dec) the
existing TCGplayer card (`TcgSalePopup`) turns into the LAST CHANCE card: a red scrolling "LAST CHANCE" marquee, a flashing border, a
"Sale ends in 31h 05m 09s" countdown that ticks off the real clock and removes the card at zero, and TCGplayer's own two or three
tagged links. The bar's chip flashes LAST CHANCE on the sites that carry the sale link. Facts claimed are only TCGplayer's own (10% store
credit, 11PM New York time on 30 Nov, from its Impact affiliate email of 17 Nov and its banners). It keeps every UX rule: once a visit
(the same prompt slot), never while the visitor is typing (opens 5 s in rather than 9), no backdrop, nothing moved, no eBay or Amazon
link, affiliate tags untouched, `prefers-reduced-motion` stops the movement. One deliberate exception to "closed for good": the earlier
✕ does not keep THIS card away, because the final push is a new message; its own ✕ keeps it away for six hours. The offer calendar
takes over after the sale as before. The files can lose the last-chance code after 1 Dec. `tests/bf-mode.test.ts`.

## 2026-11-30 — The offer calendar knows the year's named shopping days (owner)

Bill (2026-11-30): "make sure we are prepared for these". `offerPhase` (lib/offer-calendar.ts, the same file in every site) now
names the shopping days that have a fixed rule: Black Friday to Cyber Monday (from 2027, the day after the fourth Thursday of
November; the year BF_MODE runs TCGplayer's own sale it keeps the slot), Green Monday (second Monday of December), Boxing Day,
Lunar New Year (published dates in `LUNAR_NEW_YEAR`), Valentine's Day (9 to 14 February) and Singles Day (11 November). The
chip and the TCGplayer card's headline follow it; the words still claim only TCGplayer's standing offer. A sale whose dates its
organiser announces each year (Prime Day, Click Frenzy, EOFY, a partner's own promotion) is never guessed: a standing weekly
watch adds it as a site's OfferEvent or a new BF_MODE once it is published.

## 2026-11-30: Tools hub, selling-fee calculator and movers go in the sitemap (SEO audit)

The crawl audit (`crawl-audit-sites` in TCGEmpire, now with titles, descriptions and link text) found `/tools`,
`/tools/selling-fees` and `/movers` indexable and linked from the nav but missing from the sitemap; `/tools/selling-fees`
was already in `PROSE_PAGES` (no lastmod), so leaving it out was a slip. All three are added. `/restocks` stays out, as
its own entry asked, until its visits are read; its title is shortened to fit Google's ~60 characters. Every other check
passed: no broken internal links, no missing or duplicate titles or descriptions, no vague or empty link text.

## 2026-11-30: The sale card sits above the buy bar on phones (Click Integrity)

TCGplayer's sale card (`TcgSalePopup`) is fixed to the foot of a phone screen at z-index 60, exactly where the product page's quick-buy
bar sits, and it stays until ✕: it hid the bar's buy button. On DexCompare, phone store clicks per visit fell from about 0.50 to 0.30
(and 0.18 under LAST CHANCE) from the day the card shipped, while TCGplayer clicks only rose from 0.05 to 0.10. Now, while the bar shows,
the card's bottom edge sits above the bar (globals.css): both stay on screen, and the card's rules (once a visit, never while typing, ✕)
stand. Owner, 2026-11-29: deploy sale work urgently and ignore the deploy limits. `tests/tcg-card-buybar.test.ts`.

## 2026-11-30 — The TCGplayer sale card never covers a bar at the foot of the screen

On phones the sale card (TcgSalePopup) is a sheet along the bottom at a high z-index. On Dex it hid the quick-buy bar from 28 Nov and phone store clicks per visit fell by about a third (Click Integrity). While the card is open it now checks the bottom edge every 600 ms. Any fixed or sticky bar there (a quick-buy bar or a dock) lifts the card above it. The same code is on every card site, because each has its own bottom bars. Rides the next release: the CSS lift (Click Integrity, same day) already shipped for the quick-buy bar, and its !important rule wins where both apply.

## 2026-11-30: Set pages follow their products, and guides say who publishes them (core update guidance)

Owner, 30 Nov: fix our SEO "based on the core update" (Google's core updates page and its people-first self-assessment).
Google impressions fell from about 650 a day (15–24 Nov) to 212 on 25 Nov, 19 on 26 Nov and 11 on 27 Nov. There was no
technical fault: crawl stats were 100% OK, there was no manual action, and the crawl audit found 0 broken links and 0
duplicate titles. What the guidance names, and the data shows, is scale without substance. 1,077 set pages were in the
sitemap, and only 14% of them had any impression in 90 days. 434 sets had no indexable product (they list noindex pages)
and 316 had only one (they repeat that product page). Changes:

- `setIndexable` (lib/data.ts): a set page is indexed and in the sitemap only with `SET_INDEX_MIN` (2) or more indexable
  sealed products. 327 of 1,077 sets qualify today. The rest stay live, `noindex, follow`, and nothing 404s or moves (the
  URL freeze holds). This is the set half of #116 (19 Nov, never merged), with the bar raised from one product to two.
- Guides (`/blog/<slug>`): a visible "Published by Bill and George" line, linked to /about, with the date and a link to
  /methodology. The guidance asks "who created the content" and "how"; the About page already said who, but a guide did
  not. It says "published by", never "by", and the Article JSON-LD keeps the site as author: the founders publish the
  guides but do not write each one by hand, and a byline must not claim otherwise.

Read on 14 Dec, against 15–24 Nov: impressions a day, and the share of sitemap set pages with an impression.

## 2026-11-30: Product pages answer the buying choice ("where to buy it now", "is now a good time")

Owner, 30 Nov, after the core update: Google rewards pages "that really help someone decide… titles and headings focused on the
choice… answer the next question someone has". Ported from DexCompare (CompareEmpire #421) and MTG Compare (#329):

- The price table's h2 reads "Where to buy it now: N stores in stock" (distinct stores with the product in stock, any market,
  never TCGplayer, eBay or Amazon), and stays "Compare prices" when none has it.
- "Is now a good time to buy <product>?" (`lib/buy-timing.ts`) sits under "Is it worth it?", with its own FAQPage JSON-LD.
  It places today's cheapest in-stock US store price against the median and low of that product's US store-low series
  (data/store-lows) over the last 30 days. It is asked only with 7 or more priced days and a US store price (3,104 of 4,604
  sealed pages on 30 Nov). Never TCGplayer, eBay or Amazon, never converted, never a forecast, and it says so.
- Dex's "best value way to buy the packs" answer is not ported: it needs pack counts, and this site claims none.

## 2026-11-30: "Which product should I buy?" guides for the games no sister covers

Owner, 2026-11-30: "useful guides to get our seo up", after the core update rewarded pages that help someone decide. Five guides
(Flesh and Blood, Star Wars Unlimited, Weiss Schwarz, Digimon, Union Arena; `src/content/blog/which-product-to-buy.ts`) answer
the first choice a buyer makes: which kind of product. Each is built around `{{study:buy:<game>}}` (`lib/buy-guide.ts`): for
every kind of sealed product, the newest released one a US store has in stock today, its cheapest US store price, TCGplayer's
market price and the US store count. Class and premium editions (Mastery, Precious, Carbonite, Collector) are never the
"booster box" or "booster pack" row, and box toppers never appear. No pack count, MSRP or forecast anywhere
(`tests/buy-guide.test.ts`). Fusion World is left out until more than a few US stores carry it. The sister-site games
(Magic, Pokémon, One Piece, Lorcana, Riftbound, Yu-Gi-Oh, Gundam) get none: their sisters rank for those questions.

## 2026-11-30 — Product meta description leads with the buying answer

Owner's decision-first SEO rule (after Google's November core update): a product page's description now opens with the one
real answer a buyer wants, "cheapest in stock at a US store is $X at <store>, TCGplayer's market is $Y" (`productDescription`
in `lib/hub-snippet.ts`, the same `usStoreLow` as the hubs: a store's own in-stock US-dollar price, never TCGplayer, eBay,
Amazon or a pre-order). With no US store in stock the older "is worth about $Y today" sentence stays, and a page with no
price claims none. Title, canonical, indexing and every URL are unchanged. Read Google clicks/CTR on product pages with the
14 Dec core-update read (`tests/hub-snippet.test.ts`).

## 2026-12-01: The product page's Discord box names the game's own hub room

The hub's invites after ten days: MTG Compare 8, RiftCompare 5, DexCompare 3, TCG Prices 0, with the same box,
wording and placement on all four sites, so the box itself explained nothing. The one untested lever is naming the
game: on a product page the box now says "<Game> restocks and price drops, free in #<room> on Discord" for the seven
games with their own room (`hubRoomOf` in `DiscordCta.tsx`), and keeps the general wording with a pointer to
#more-tcgs for the rest. The footer keeps the general wording. TCG Prices keeps its own invite (s8YRcSgxRy, 0 uses
on 30 Nov), so its count from 1 Dec is this test's read, taken on 8 Dec beside the email invite. Same box, no new
prompt.

## 2026-12-01 — Premium keeps the ads (owner)

The owner found that "no ads" was a Premium perk while most new accounts were on a free pass or the free week, so those visitors saw no eBay or TCGplayer links at all. Those ads are useful to a buyer and are the sites' income, so **members see every ad**. The `data-adfree` flag is never set now (the boot script is empty, the sync only clears a leftover one) and every "no banner ads" / "ad-free" line is gone from the Premium copy. The pop-up rules still hold: one a visit, never while typing, no eBay or Amazon in pop-ups.
## 2026-12-01: Sealed Sniper posts link eBay and TCGplayer through our affiliate tags

The owner asked for it ("our bot should have some affiliate links to ebay and tcgplayer"). Each post in a drop now
ends "Compare every store · eBay · TCGplayer *(eBay and TCGplayer are affiliate links)*" (`dropLinks` in
`lib/sniper.ts`): a tagged search of the market's own eBay (US, UK, AU, CA; none for the EU or Singapore) and
TCGplayer's own product page through the Impact link, both tagged `tcgprices-discord-<market>-<kind>-<product id>`.
This reverses the earlier "no eBay link of our own" in the post. Still no eBay price anywhere, no eBay API call, and
the script itself never names eBay. Telegram gets the same links as plain text. The #sealed-sniper topic also states
the links are affiliate links.

## 2026-12-01: the card page's Discord box gets its own invite

The game-room box on the card page (#255, read 8 Dec) used `s8YRcSgxRy`, the same invite as the footer box and every TCG
Prices email, so its joins could not be told apart. It now uses `SITE.discordInviteRoomBox` (`4Yk724J47T`, made by the hub
bot's `invite` mode in TCGEmpire); the footer and emails keep `s8YRcSgxRy`. The 8 Dec read counts the new code alone.

## 2026-12-01 — Christmas gift ideas in the TCGplayer card (owner)

Bill (2026-12-01): after Cyber Monday the site should be poised around Christmas, with pop-ups that carry suggestions. From the end
of TCGplayer's sale through the offer calendar's Christmas phases, the TCGplayer card is a big, calm gift guide: the calendar's words
(TCGplayer's standing offer only) and four gift ideas, each a tagged TCGplayer search. Once a visit, never while typing, nothing flashes.

## 2026-12-01: The sale bar's paid link is its button

Owner (1 Dec): "make the see the deals underlined and the ad the actual button for all sites". The partner link (eBay Daily Deals or
TCGplayer's standing offer) is the yellow pill with its "Ad" label inside; our own deals page is an underlined link. Released urgently on the
owner's go (decision card, 1 Dec 07:36 UTC).

## 2026-12-01: Singles move onto tcgprices.app

Owner, 2026-12-01: "let's merge TCG singles DB and TCG prices.app … we pretty much want the entire TCG Singles DB site to get
put onto tcgprices.app", with its phone bottom bar and card scanner (he chose on 30 Nov to wait for the 9 Dec Google read, then
asked for it now). The singles app stays its own repository (`Specifxx/tcgsinglesdb`: its 222 MB of card data, daily import,
store crawl and CDN cache) and now answers under the basePath `/singles`; this site proxies every `/singles` path to it
(`next.config.js` rewrites, `tests/singles-proxy.test.ts`), so the visitor's address bar is tcgprices.app throughout and none of
that data is bundled into this site's functions (bundling 105 MB of card files into every function here was the alternative).
Every old singles URL 301s to the same path under tcgprices.app/singles (that repository's `next.config.js`), and its
canonicals, sitemaps and IndexNow pings name tcgprices.app/singles. Its pages carry TCG Prices' name and logo, and their logo
and a "Sealed" link lead to this site's home.

- Order matters: this proxy ships first. Until the singles app's own release (21:23 UTC) its /singles paths 404, but nothing
  links there yet; once it ships, its old URLs redirect here and the proxy already answers.
- The phone bottom bar's tabs are now Home, Singles, Scan (the singles app's card scanner), Search and Collection, the singles'
  own tab icons; the cart stays in the header. Singles tabs are plain links (another app: a full page load, never this app's
  client router).
- `robots.txt` lists the singles sitemap index and keeps `/singles/api/`, `/singles/out/` and `/singles/search` uncrawled.
- Follow-up: the collection app reads the singles' open API at tcgsinglesdb.com/api/open, which then redirects here; point it at
  `/singles/api/open` once the singles release is live.

## 2026-12-02: Job D fixes from the 30 Nov page scorecard (selling-fees, price-report)

/tools/selling-fees (61 impressions, position 11, no clicks) got a specific title ("TCG Selling Fee Calculator: TCGplayer vs eBay"), a description that states the real rates the calculator uses, and a visible "rates used" list. /price-report (79 impressions at position 38, no clicks) is noindex,follow and out of the sitemap, per the scorecard verdict; it stays in the nav. The Unova Heavy Hitters page and /games/yugioh already carry the data-written descriptions (#252, 23 Nov hub snippets): recheck their CTR after the next release rather than editing again.

## 2026-12-02: "Share this deal" button retired

The group-chat share button under the best price (DropShare, 23 Nov) logged 2 shares and 0 visits from its links across all nine card sites from 23 Nov to 2 Dec, including Black Friday and Cyber Weekend. Product & UX rule (24 Nov handover): near zero after Cyber Weekend means remove it to cut clutter (UX guard, Bill 23 Nov). The component and its mount are gone; the text helpers in lib stay (tested, cheap) in case a share idea comes back as a test. The regular Share button is unchanged.

## 2026-12-02: ads on every page, for every visitor (owner)

Bill, signed in as Premium, saw almost no ads: `AdRouteGate` hid the gutter column and phone dock on Premium, account, sign-in,
collection, watches, giveaway, profile and dashboard pages (2026-11-19), and those pages draw no inline block of their own. Premium
ad-free was already dropped earlier today; this is the other half. The gate and `lib/ad-free-paths.ts` are deleted; the layout's
`SiteBanner` draws the one banner row under any page that has no block of its own (pages in `OWN_AD_PREFIXES` keep theirs). Nothing reads
the session, so every visitor sees the same ads. Unchanged: one prompt per visit, never while typing, no eBay in pop-ups, no Amazon in
pop-ups or the strip. `tests/ads-for-everyone.test.ts` pins it. Supersedes the 2026-11-19 ad-free-pages entry.

## 2026-12-03: eBay and TCGplayer lead the one price table again (owner)

Owner, 2 Dec (all sites): "eBay and TCGplayer should behave exactly like the other store prices … except they have an extra best price tag
(if they are), are always shown on top, and have coloured buttons." This reverses the 2026-11-23 and 2026-12-02 "Marketplaces block below the
stores" (`marketplacesBelow`) on the card page and in the quick view. The table is again eBay (a tagged search row with our labelled estimate,
never an eBay price), TCGplayer, Amazon (a live price from its own API only), then every store by delivered total, in the store rows' layout
with the cart button and stock age; "Best price" stays on the cheapest row, TCGplayer included. Links, tags and rel="sponsored" unchanged.

## 2026-12-03: Yu-Gi-Oh! type hubs leave the index (Job D, page scorecard 2026-11-30)

`/games/yugioh/booster-pack` had 105 impressions at position 50.9 and no clicks; YGO Compare ranks Yu-Gi-Oh! sealed. `typeHubIndexable`
(`lib/game-hubs.ts`, `NOINDEX_TYPE_HUB_LINES` = ygo) makes every Yu-Gi-Oh! type hub `noindex, follow` and drops it from the sitemap;
the pages stay live and linked, and `/games/yugioh` stays indexed. Other games keep the GAME_TYPE_MIN rule. Read the hub's rank on 21 Dec.
`/price-report` and `/sets/promo-cards` were already noindex (#247 and the price-report entry), so nothing to do there.
## 2026-12-03: The pop-up advertiser test, TCGplayer's card against live eBay listings

The owner (2026-12-03): "change the pop up ad from TCGplayer to eBay listings across all sites and see if that gives us more
revenue". An explicit, one-off override of the standing "no eBay in pop-ups" rule, for this test only. Only a split can show
whether eBay earns more, so it is 50/50 by visitor, not a switch (RiftCompare DECISIONS.md, 2026-12-03, has the full entry).

- `lib/popup-arm.ts` + `lib/popup-ab.ts`: the corner card (`TcgSalePopup`) is `tcg` (today's) or `ebay` for half the visitors,
  sticky in localStorage `pop-arm`, 3 Dec 03:00 to 10 Dec 03:00 UTC (`POPUP_TEST`), then everyone is back on TCGplayer's card.
  The eBay arm keeps every rule of the slot (once a visit, never while typing, the visit's one prompt, no backdrop) and shows up to
  four live eBay listings from this site's own day-old eBay data (cardAds tiles through /api/popup-ebay): no new eBay call. Labelled "Ad · eBay", rel sponsored,
  its own EPN placement (`from=ebay_popup` on /go), never Amazon. A market with fewer than two listings shows TCGplayer's card and is recorded
  `ebay_empty`. The last-day Cyber Monday card is never part of it.
- Measured with `popup_shown {arm, site, market}` and `popup_click {arm, site, kind}` (3 properties each) and the networks' own
  custom id per placement; read on 6 Dec (first) and 10 Dec (earnings per exposed visitor). Keep eBay: `popupArm()` returns `ebay`.

## 2026-12-03: The index gate needs two stores and a TCGplayer price

The Search Console ranking review of 3 Dec (`/mnt/project-files/seo/ranking-review-2026-12-03/report.html`) found
tcgprices.app's impressions down from 4,116 to 246 a week from 25 Nov. It was a site-wide demotion with no manual action,
and 84% of sitemap URLs had no impression in 90 days. The prune plan for all five sites was approved under the owner's
standing rule (take the recommended option).

From now on a product page asks to be indexed (and can go in the sitemap) only when two or more stores have it in stock
AND it has a TCGplayer market price, or when Search Console already shows it (`data/gsc/restore.json`, the weekly
script's list). Two paths are gone: one store plus four history days, and an upcoming set with any price. Everything else
stays live, linked and `noindex, follow`, with no URL change. On today's data this takes indexable sealed pages from
1,160 to 1,031 of 4,630; set pages follow their products (`setIndexable`). No new page types before the 17 Dec re-read.

## 2026-12-03: The Premium trial copy is gone (owner)

Owner, 3 Dec: the Premium card trial converted badly and the free week / 3-day pass already give a taste, so it is off network-wide. RiftCompare's checkout (which this site's Premium panel opens) now charges the plan at once (TCGEmpire, `PREMIUM_TRIAL_DAYS` = 0), so every "14 days free", "Start free trial" and "not charged until day 15" line here is replaced by plain Premium copy (US$4.99 a month or US$39.99 a year, cancel any time). Trials already running are unchanged. Merge with the TCGEmpire change so the copy and the checkout agree.

## 2026-12-03: Drops widget and The Spread's share charts

Top of funnel (owner via the community thread: "attention is all we need"). Two free, linkable assets that pitches and
partner asks can offer:

- `/embed/drops/<room>` (`lib/drops-embed.ts`): the Discord hub's embed spec (26 Nov). One game per widget (pokemon,
  one-piece, riftbound, magic, lorcana, yugioh, other, all), the newest five drops the Sniper actually posted (the same
  log `/restocks` reads), each linked to its product page with `utm_medium=embed&utm_campaign=sniper-<room>` and the
  host's own hostname as `utm_source` (read from the referrer inside the iframe), plus one quiet "Get these in your
  Discord" link to that room's invite. Static per room, rebuilt with each release, noindex, nothing that moves the host page.
- `/the-spread/<id>/chart/<1-3>`: three PNG charts per edition (store gap by market, US gap by product type, Black Friday),
  drawn only from the frozen edition file, each with the source, edition and price date on the image. Built once at deploy.

## 2026-12-03: Giveaway rounds, winners spotlight and next giveaway (TCGPrices)

Owner (2026-12-03): winners get a spotlight, the next giveaway starts as soon as this one closes, and the rules say what happens
if a winner does not reply. RiftCompare holds the entries, the draw, the claim form and the automatic redraws (TCGEmpire PR "Giveaway
winners spotlight..."); this site keeps a copy of the rounds (`GIVEAWAY`, `GIVEAWAY_NEXT`, `currentGiveaway` in `lib/giveaway.ts`) that must match
RiftCompare's `GIVEAWAYS` entries. The next round opens 15 Dec 2026 00:00 Sydney, closes 14 Feb 2027 23:59, drawn 15 Feb. `/giveaway` is now
`force-dynamic` with a six-hour CDN header (`next.config.js`) so it rolls over and shows the winner (read from RiftCompare's
`/api/giveaway/winners`, chosen name only) without a deploy. Never show an address, email or real name there.

Revision, same day (owner, 2026-12-03): this site runs NO next giveaway (it is not doing well). `GIVEAWAY_ROUNDS` holds only the December round, so
the page keeps showing its winner and the timeline after the close, and `nextGiveaway()` is null. RiftCompare still draws and runs the claim flow.

## 2026-12-03: Advanced filters are Premium (owner), visible and padlocked

Owner: make the advanced filters users asked for Premium on every site so people have a reason to buy. On the list pages' bar (`ListControls.tsx`) three things are Premium's: the **% under market** sort, new **10%+ / 20%+ under market** floors, and **Save this view** (up to 8 filter hashes per page, kept in this browser). Rules, all pinned by `tests/feature-lock.test.ts`:

- **Visible, never hidden.** A free or signed-out visitor sees each control with a padlock; pressing it opens an in-place prompt (`LockedHint`: what it is, US$4.99 a month or US$39.99 a year, "See Premium" or "Sign in or get Premium"). It shows only after a press: no page-load popup, never while typing.
- **Enforced in the effect, not by hiding.** The sort and the floor are ignored unless the browser's membership (`usePremium`) says member, so a shared link with `#sort=under` or `#under=20` does nothing for a free visitor, and works for a member the moment the membership resolves.
- **Free and unchanged:** the cheapest price, every price row and the "% under" figure on a tile, price both ways, newest, most stores, in stock, set, year, price band and the name filter. The membership entitlement is RiftCompare's (US$4.99, 14-day trial path unchanged); the price is not touched.
- **Measured per feature:** `premium_locked_click {feature, signed_in}`; /premium carries the feature (remembered for the tab) in `premium_view`, `premium_trial_click`, `premium_checkout_open`; a visitor who must sign in first carries it as the sign-in `src` so RiftCompare stamps the new account `sister:<site>:<feature>`. Feature names are `under_market` and `saved_views`.
- /premium and its page copy list both features.

Ported by hand to the sister sites with the same bar. Not gated (free users rely on them to find the cheapest price): every basic sort and filter above.

## 2026-12-03: a launch reference 3+ stores set is held for a week

An upcoming product's store prices are judged against the lower of TCGplayer's pre-order market and the median of 3+
distinct stores (2026-11-20). That made a cliff: the Weiss Schwarz Persona 30th Anniversary Booster Box (release 18 Dec)
had three US pre-orders on 2 Dec (US$43.99, 44.95, 63.00 against a US$199.69 market); on 3 Dec one of the three left,
the reference fell back to the market, and the other two, the same listings at the same prices, were refused with it,
leaving the page with TCGplayer only two weeks before launch. Now a reference 3+ stores set is kept in `meta.json`
(`launchRefs`, upcoming products only: the reference, when and which stores) and stands for `LAUNCH_REF_HOLD_H` (7 days)
from the last import that saw 3+ stores, while at least one of THOSE stores still lists the product
(`heldCentsFor`, `heldLaunchReference`, `nextLaunchRefs` in `lib/import/sanity.ts`; used by the crawl's held listings
and the sister band). A newcomer alone is never judged against it; a day when 3+ stores put the median at the market
drops it; it never rises above TCGplayer's market, and the 40% / 50% floors still apply. The first run seeds it once
from the previous import's own kept rows (3+ in-stock stores); only a run whose sister band ran rewrites it.

## 2026-12-03 — Pop-up ads off on every site (owner)

Bill (2026-12-03): "are the pop up ads getting any clicks on our websites? if not then get rid of them as they cause annoyance".
Measured in Vercel Web Analytics and the earnings tags. Since TCGplayer's sale ended (2 Dec 06:00 UTC to 3 Dec 21:00 UTC) the
corner card brought 9 buy clickers across Rift, OP, MTG and Dex together (Rift 0, OP 2, MTG 2, Dex 5) against about 640
buy clickers on those sites; the eBay vs TCGplayer test (from 3 Dec 03:00 UTC) showed the card to about 500 visitors for 5
clicks (1%: TCGplayer arm 3, eBay arm 2), far too few to ever read by 10 Dec. In 30 days, pop-up tags carried 5 TCGplayer
sales (A$52.54, nearly all in the Cyber Weekend sale) and no eBay sale; the deals pop-ups (KaeYoung, Scent, Figure, Compare
Empire, Cam, Motor, Wargame, Wax) and BrickCompare's corner promo send no click event and carried no tagged sale. Threshold:
a pop-up stays only if at least 2 in 100 visitors who see it click, or it earned A$20+ in tagged sales in the last 7 days
outside a sale. None passed, so the switch (`CORNER_CARD_ON` / `DEALS_POPUP_ON` / `PROMO_POP_ON`) is false. The sale bar,
in-page offers and price rows stay. The test ends early with no winner. Turn one back on only for a real sale, and measure it.

## 2026-12-03 — The test kit, and t1 (owner: "more A/B testing on revenue, growth, retention")

The same A/B kit as DexCompare and MTG Compare (`src/lib/xp.ts`, `components/Xp.tsx`, `tests/xp.test.ts`): a test is a line in
`XP_TESTS`; the coin is tossed in `<head>` before the first paint and writes the CSS that draws the visitor's arm; every arm is in
the server HTML (`<XpShow>`, the non-control arms `hidden`), so the CDN copy is one page and nothing moves. ONE Vercel event `xp`
{k: "<test>:<arm>:<stage>"}: `seen` (once a visit), `first` (once per browser), and the goals for every test the visit saw:
`buy`/`paid`/`tcg`/`ebay` from BuyClickTracker, `signup` from the alert and weekly forms, `back` (a later day within 14 days).
RiftCompare's earnings refresh reads it with its server token (TCGEmpire `lib/earnings/experiments.ts`) for Empire HQ and the
Monday report. Verdict rule as ops/ab-daily/RULES.md: none before the end; p < 0.05 on the first goal ships the winner.

This site runs t1 (retention, 5-19 Dec 2026, pooled with Dex and MTG): the weekly price drops email (`KeepUpStrip`, email only,
placement "card") under the price alert on a product page, against none. r1 and g1 (Dex, MTG) need a best-price card, which this
site does not have by design (2026-11-14: no row marked the cheapest).

## 2026-12-04: The "which tool next?" box is removed: no votes

The ToolInterest demand test (2026-11-18) was read on 4 Dec from Vercel Web Analytics, 19 Nov to 2 Dec: no `tool_interest` vote
on TCG Prices' card pages (252 buy clickers in the same window) and one on MTG Compare's. Nothing clears the go rule of 5 taps per
1,000 product viewers, so nothing is built from it, and the box is removed.


## 2026-12-03: Ad placements that get no clicks are switched off (owner)

Bill (2026-12-03): "can we also remove any of the other ads that aren't getting clicks pls", after the pop-ups went the same day.
Measured over 19 Nov to 3 Dec in Vercel Web Analytics (buy_click by placement) and over 30 days in the earnings tags. The banner
pairs, gutter columns, phone docks and strips drew about 1 clicking visitor per 1,000: DexCompare 21 of 20,352 visitors for its
banner pair and 15 for its gutters, MTG Compare 23 of 41,525 and 5, RiftCompare 18 of 6,473 and 4 (dock 3). Their 30-day earnings
across every site were about A$70, most of it in the Cyber Weekend sale; most sites' blocks earned nothing. The bar is the pop-ups'
one: a placement stays only at 2+ clicks per 100 viewers or A$20+ a week outside a sale. None of these passed, so each has an
`*_ON = false` switch at the top of its component (mounts left in place, so turning one back on is one line). What stays: the price
rows with eBay and TCGplayer at the top, the sale bar, the quick view's eBay and TCGplayer pair where it earns (DexCompare: 186
clicking visitors and about A$100 in 30 days), and the heavy-ad test's own placements until it is read on 10 Dec. Ads that stay are
shown to everyone, Premium included.

## 2026-12-04: The offer bar shows only on dated sale days

Owner, 2026-12-04 ("yep lets change it then please"), after the 3 Dec read of the top bar. Over 30 days the bar's paid
TCGplayer button drew about one click per 1,000 visitors (Dex 6 of 9,184 visitors in the sale and 4 of 5,977 after it,
MTG 4 of 4,830 and 1 of 1,914, Rift 4 of 961 and OP 3 of 355 after it). Its tagged earnings were A$0. What the bar was
worth came from sending visitors to the deals pages during the sale (Dex deal pages ~1,100 visitors with 287 buy
clickers, MTG ~950 with 112), and that traffic fell away once the sale ended.

So `offerBarDue` (lib/offer-calendar.ts) now decides whether the bar shows at all. It shows for the site's own event,
on a named sale day (Black Friday, Cyber Monday, Boxing Day), or, on a TCGplayer site, while TCGplayer's Christmas
order-by date is still ahead. Any other day there is no bar. `offerBarPaid` allows the paid button only beside that
order-by date. The TCGplayer sale card (pop-up) is unchanged. This replaces the 28 Nov rule that the bar runs all year.

## 2026-12-05: the eBay estimate sits just under the lowest store price

Bill: "the estimated eBay prices are way too high … for ALL estimated eBay prices (when there is no eBay price) make it just a
little less than the current lowest price." `lib/estimate.ts` now returns 2.5% under the cheapest in-stock store price (one price per
store, in the market's currency, never eBay, TCGplayer, Amazon, pre-orders or converted), rounded down to the cent, at least one
cent under it. It needs one in-stock store, not two. The median rule of 2026-11-29 is gone. The label is unchanged: "Estimate · not
eBay's price". Amazon rows still never carry an estimate (Associates policy 2(b)). `tests/estimate.test.ts`.


## 2026-12-05: Paid rows blend in as ordinary price rows

2026-12-05, owner (Bill): paid rows blend in as ordinary price rows at the top; only the Best price tag and a small Ad tag remain; no coloured or larger pinned rows.

The eBay, TCGplayer and Amazon rows keep their place above the stores and wear the store rows' button classes. The TCGplayer rows no longer carry the blue button. The "Sponsored" labels on the strips near the table, the quick view and the banners are now "Ad".
## 2026-11-30: Bot clicks stop at the redirect: HEAD, no Accept-Language and more crawler names go out untagged (owner)

Owner (2026-11-30): the affiliate dashboards (Impact, EPN, Awin, Amazon) showed outbound clicks peaking near 45K a day over about two weeks with
conversions flat (0.32%), so bots and crawlers were following links. Every outbound link already went through a redirect here (`/go` or
`/out/tcgplayer`) with `lib/bot-click.ts`, which untagged only a declared crawler or an empty User-Agent. A crawler that came back with full
browser headers (14 Nov) reached the networks tagged, by design (2026-11-22).

Changed: the redirect now also sends a request to the merchant's own page, with no affiliate parameter, when it is a **HEAD** probe or has **no
Accept-Language** (`untagReason`), and the crawler list gained `anthropic`, `scrap`, `whatsapp`, `discordbot`, `slackbot`, `twitterbot`
(`bot\b` already covered Googlebot, Bingbot, Yandexbot and the rest). A listing URL that already carries our EPN or Amazon tag (eBay's
`itemAffiliateWebUrl`) is stripped before it is sent (`stripAffiliateParams`), so an untagged click really is untagged. Every click logs one line,
`{"evt":"bot_filter","route":…,"verdict":"allowed"|"untagged","reason":…,"allowed":n,"untagged":n}`, with the instance's running counts.

Never a 403: a person this misjudges still reaches the shop and costs us only the commission, which is the safe side of the trade (it reverses the
2026-11-22 line that a missing Accept-Language stays tagged; that line protected the sale, this one protects the network's click count, and the
owner chose it). Still tagged, on purpose: a missing Sec-Fetch-* (iOS before 16.4, in-app browsers) and a Sec-Fetch-Site of `none` or `cross-site`
(a pasted link, Discord, an email). Not done here: eBay, Amazon and Awin links that sit directly in a page's HTML on sites without a redirect for them
(see the pull request).

## 2026-12-07: The header fits every window; a phone's search is a button until tapped

Owner (7 Dec): review the non-flagship sites' design and usability and ship the major fixes. Measured on this site: between 1024 and
1366px the header row (logo, six sections, search, theme, Premium, market, Sign in, cart) was 36 to 228px wider than the window, so every page
scrolled sideways on a laptop; on a phone the search field was 39px wide and read "Sea"; and on a product page the "Share · get a deal"
button sat on top of the product's name.

Changed: the section row shows from `xl` (1280px), where the whole row fits; below it the menu button carries the sections, as on a phone.
Premium steps aside between 1280 and 1440px (it is first in the menu there). Under 640px the search is a round 44px button until it is
tapped, then it takes the whole row as before (`.hdr-search:not(:focus-within)` in `globals.css`); the row's gaps tighten under 380px so the
cart test's icon fits a 360px phone. The product page's title row wraps, so Share drops under the name. No URL, title, h1 or copy changed.
`tests/search-dropdown.test.ts` and `tests/minimal-look.test.ts` pin the breakpoints. Measure the row at 360 to 1920px before adding anything
to it.


## 2026-12-07: The test kit lost its exposures on load; t1 restarts 8 Dec

`seen` was sent on mount before `@vercel/analytics` had made `window.va`, so it was dropped on every page load. The boot script now
makes the same queue (`window.va` → `window.vaq`) first, so no event sent on load is lost (tests/xp.test.ts). t1 runs again 8 to 22
Dec with the same coins (DexCompare and MTG Compare DECISIONS.md, same date).

## 2026-12-07: Three posts from this week's demand (January calendar, Chromatic Ascension, Homeworlds)

Owner, 7 Dec: publish posts on what is hot now and get them indexed. From `data/demand.json`: the Chromatic Ascension booster box and
the Homeworlds booster display are the second most-clicked products of the week and had no page of their own, so each gets a
single-set price post framed on the choice (box or case; standard or Carbonite). `/blog/new-tcg-releases-january-2027` follows the
December calendar for games no sister covers. Sets whose table would be all dashes for a US reader (Fusion World starter decks 13 and
14, the Umamusume starter display) are left out until stores list them. Dates are TCGplayer's listed dates only; no contents, pack
counts or MSRPs.

## 2026-12-07 — Advertise with us: Bronze, Silver and Gold packages for companies

Owner: "an advertise with us page and tiers for companies ... priced appropriately for pretty much all of our websites ...
connected with Stripe". He approved the prices the same day.

- `/advertise` (in the footer and the sitemap) is the companies' page: this site's real 30-day audience, the one ad format,
  the three packages with their prices, the rules and the questions, with FAQPage, Service and BreadcrumbList data. It
  links no other site of ours.
- This site stores nothing and takes no payment: the forms post to RiftCompare's shared service (as the price alerts do),
  which opens Stripe Checkout, holds the card until the owner approves the ad, and publishes approved ads in a feed.
- `components/advertise/` and `lib/advertise/` are copies of RiftCompare's files (`Specifxx/TCGEmpire`,
  `components/advertise/`, `lib/sister-ads/`): prices and audience numbers change there first, then here. The charge is
  always RiftCompare's price, shown again on Stripe.
- One advertisers' box above the footer (`SponsorAds`), drawn in the browser from that feed, nothing while there are no
  ads: Bronze on browse pages, Silver also on the home page, Gold also on product pages and first. Always labelled Ad,
  never in a price table, never a best price or a deal, never changing store order.

## 2026-12-07: Singles pages are this site's own, not a proxy

Owner, 7 Dec: "I wanted the singles to be all in tcgprices.app using its own design - like a full import from tcgsinglesdb, and not
literally just a link wrapper. Like everything uses tcgprices.app quickview etc." The singles home, search, game, set and card pages
are now `src/app/singles/`, drawn with this site's header, tiles, price table, price chart and quick view. URLs are unchanged
(`/singles/<game>/<set>/<card>`), as are titles, canonicals and which pages are noindex (a game marked `index: false`, an
unreleased card, a set's page 2 onward, search results).

- Data: `scripts/fetch-singles.sh` copies tcgsinglesdb's catalogue, store rows and totals into the git-ignored `singles-data/` at
  every build (sparse clone, about 10 s and 110 MB). Card history and details are read from raw GitHub at the commit the build copied,
  cached by the CDN with the page. The folder sits outside `data/` on purpose: every route that reads `data/` traces the whole folder,
  so under `data/` sixty functions carried 100 MB of cards; outside it only the six singles routes and the quick view carry it.
- Store rows become ordinary offers (each store's own Near Mint US$ price, unpaid, below eBay and TCGplayer), so the price table and
  quick view need nothing new. A card's quick view key is `s~<game>~<set>~<card>` on `/api/quick/`.
- Still proxied to tcgsinglesdb (`SINGLES_PROXIED` in `next.config.js`): the scanner, the sell desk, its card API, its paid-link
  redirect, the singles sitemaps and their assets. They move next; then the old app retires. `Link` sends those paths as plain
  links, since they belong to another app.

## 2026-12-08: Sealed Sniper posts fewer, better finds

Owner, 8 Dec, on the Discord hub: "How do we ensure quality over quantity and that its super high quality". The audit of the
hub's rooms found the Sniper posting restocks that were dearer than TCGplayer's market as "deals" (27 Nov: a One Piece box at
C$329.95 against a US$186.55 market; 30 Nov: a case at US$1,190 against US$1,102), up to 8 posts twice a day, a Chrome
extension ad line on every drop for 16 days, and a US-dollar market price beside C$, A$, £ and € prices with no label.

- `RESTOCK_BAND` is 60-100% of market (was 60-125%): a restock above market is a listing, not a find. A first pre-order keeps
  the old band as `PREORDER_BAND`, because an unreleased product's market price is thin.
- `MAX_POSTS` 5 (was 8), `MAX_RESTOCKS` 3 (was 5). The ranking is unchanged, so the five are the best five.
- The head says "finds", never "deals" (`dropHead`), and carries the stock caveat once; each post only says when it was checked.
- Outside the US the market line reads "TCGplayer market (US): US$…". Nothing is converted for display, as before.
- The extension line ended on 8 Dec (`EXTENSION_PROMO_UNTIL`); a drop carries the finds and nothing else.

The bar every bot post is held to is in project memory (`discord-quality-bar-2026-12-08`): a real saving or a real restock at or
under market, checked live, one clear currency, no ad riding on it, no ping.

## 2026-12-08: The footer no longer links Deal Planet

Owner, 8 Dec, on a decision card: fold Deal Planet into the hub (6 members, no votes, every bot post a card deal the hub
already has). `SITE.dealPlanetInvite` is unset, so the footer's Discord box shows the hub's line alone; the `also` line in
`DiscordCta` stays as an unused option. TCGEmpire DECISIONS.md, same date, has the rest.

## 2026-12-08: A weekly watch for new games on TCGplayer

Owner, 8 Dec ("build all of these", the earnings review's upgrade 7). The two sites that earn most per visitor, RiftCompare
and Cyberpunk Compare, were each the first price site for a new game. Nothing told us when TCGplayer opened a product line
for a game this site does not list, so a launch was found by luck.

- `scripts/new-games.ts` (`new-games.yml`, Mondays 05:40 UTC) reads TCGCSV's category list (one request, one more per new
  category for its set count) and keeps `data/state/tcg-categories.json`. The first run is the baseline and reports nothing:
  TCGplayer has many lines that are not card games.
- A category id never seen before, not in `SITE.lines` and not in `src/content/new-games-ignored.ts`, waits in the file's
  `candidates` until somebody decides. The ops monitor's "New games on TCGplayer" check is amber while one waits (so it is in
  the Monday report) and red if the read is three weeks old (`lib/new-games.ts`, `tests/new-games.test.ts`).
- It only reports. A game still goes on the site as a line in `SITE.lines`, under the US$1M-a-year rule; no page, sitemap
  entry or price changes because of this file, and its commit never carries a deploy marker.

## 2026-12-08: answer-engine signals (AEO plan, NOW list)

`/llms.txt`'s summary said prices were compared "across TCGplayer, eBay, Amazon" and "updated daily": this site shows no eBay
price (links only) and no Amazon price yet (no credentials), and its other lines say about twice a day. An engine quotes that
sentence as is, so it now names only the stores and TCGplayer's market price, "about twice a day", and the citing section links
the free `/prices.json`. The Organization's `sameAs` (home page, and the new `AboutPage` JSON-LD on `/about`) comes from one list,
`SAME_AS` in `lib/site.ts`: the Instagram, this site's Discord invite and the Trustpilot profile the site already links
(`SITE.trustpilot`). `/about`'s Organization names the founders exactly as its text does (Bill and George). The AI-referral
classifier counts Microsoft 365 Copilot (`copilot.cloud.microsoft`, `m365.cloud.microsoft`). No URL, title, H1, canonical or
robots change; `robots.ts` untouched.
## 2026-12-08 — TCG Singles DB shut down: its last routes move here, tcgsinglesdb.com points at this project

**Owner:** "can we kill tcgsinglesdb entirely - like pause the project and give the domain to tcgprices? Do it immediately as it
is costing us money." The tcgsinglesdb Vercel project was the top line of the bill on 5-6 Dec (US$2.92 and US$3.37 a day).

- Nothing under /singles is proxied any more. The scanner (`/singles/scan` + `/singles/api/scan/match`), the sell desk
  (`/singles/sell`, `/singles/sell/list`, `/singles/api/sell/price`), the CORS-open card API (`/singles/api/open/*`, which My
  collection and the service worker read), the TCGplayer redirect (`/singles/out/tcgplayer`) and the singles sitemaps
  (`/singles/sitemap.xml`, `/singles/sitemaps/*`) are this app's own routes, copied from Specifxx/tcgsinglesdb with their
  imports pointed at `lib/singles/` (`lib/singles/zone/` holds the moved libraries). Their styles are TCG Singles DB's own, scoped
  under `.sdb` (`components/singles-zone/zone.css`) so they touch nothing else. The old app's about, privacy and terms 301 to ours.
- The tcgsinglesdb.com domain is attached to this project. On that host every URL 301s to the same path under
  tcgprices.app/singles (`/` to `/singles`, `/singles/x` to `/singles/x`, `/x` to `/singles/x`), except `/api/open/*`, which is
  rewritten to `/singles/api/open/*` so older collection pages that fetch it cross-origin keep working (a fetch fails on a
  redirect without CORS headers). `tests/singles-proxy.test.ts` pins it.
- The service worker's card API is this host's own (`ce-app-v2`); the old address is still cached the same way.
- The tcgsinglesdb project is paused, not deleted; the domain stays registered. Its repository keeps running the singles import,
  and `scripts/fetch-singles.sh` still copies its data at every build here.

## 2026-12-08: TCGplayer side rails show sealed products, most popular first

Owner, 8 Dec: "for the TCGplayer banner ads can we have it all be sealed products instead of cards? And make it most popular first
at the top for both sides." The live TCGplayer ad is the pair of side rails (`GutterAds.tsx`; the banners and the dock are off). The
layout now passes `sealedRailAds(14)` (`lib/card-ads.ts`): sealed products only (no inserts) with TCGplayer's in-stock row, market
price and a photo, ordered by `rankItems` over `productFacts` (lib/home-demand.ts: page views and buy clicks from data/demand.json
times what a click can earn) with exploration off. The rails deal the ranked tiles alternately (`splitSides`): first top left, second
top right, five a side; no tile is held back for the switched-off banners (`pastBanner` is gone). Links (`/go`, `gutter-tcg`), the
tiny Ad label and the width gate are unchanged; the on-page card strips (`cardAds`) are untouched.

## 2026-12-08: TCGplayer side rails rank by strict popularity

Follow-up to the entry above (owner: "most popular first"): the rails' order is now page views + buy clicks × CLICK_WEIGHT from
data/demand.json, highest first. The home-rank value (price, stock, newness) only breaks ties and orders products nobody has viewed
yet, so a dear or new product no longer jumps a more viewed one.

## 2026-12-08: A phone TCGplayer strip where the side rails don't fit

Owner, 2026-12-08: "TCGplayer earnings have dropped and I think it's because the ads aren't showing on mobile phone. We need to find
a way to show more TCGplayer ads on mobile and deploy immediately." He was right that phones saw none: the side rails (GutterAds) draw
only from 1440px, and the in-page banners and the dock have been off on every width since 2026-12-03. (The 8 Dec Impact read puts most
of the drop on the end of TCGplayer's Black Friday sale; this closes the phone gap either way.)

- Below 1440px the InlineAds mount points (already placed below each page's content: never under a hero, above a price table or beside
  a buy button) draw ONE block, `PhoneTcgAds`: sealed products on TCGplayer, most popular first, up to 8, scrolling sideways. The
  tiles are the rails' own list: the layout computes `sealedRailAds(14)` once and hands it to GutterAds and to `PhoneTcgProvider`,
  so both orders are identical. No new page placement, no eBay, no Amazon, no pop-up, nothing fixed.
- Small "Ad" label, rel sponsored through /go under `<page>-phone-tcg` (`-phone-tcg-all` for Browse), so its clicks read alone.
  The server sends an empty box of its height, hidden from 1440px up by CSS (CLS 0, nothing for crawlers). Kit pages get none.
- READ 22 Dec: phone-tcg clicks per 1,000 narrow visitors against the 3 Dec bar (2 clicks per 100 viewers or A$20 a week). If it
  is under the bar, `PHONE_TCG_ON = false` turns it off. `tests/phone-tcg-ads.test.ts` pins it.

## 2026-12-09: YGO Compare merged here, as BandaiCompare was

- Owner (decision card, 9 Dec; "for the ygocompare go with the recommendation"): ygocompare.com 301s every page to its twin
  here, and its daily import stays as the Yu-Gi-Oh! price feed (`SITE.family.merged` now `["bandai", "ygo"]`). Why: Google
  impressions fell to about zero on 10 Nov (the November core update, not the sealed-only switch) and stayed there to 8 Dec,
  while this site already carries the same products and prices on a stronger domain.
- Before the map is built, every TCGplayer group YGO Compare has a store in stock for is read here whatever its age
  (`mergedSisterGroups` in `lib/import/sisters.ts`, added to `keepGroups` in `scripts/import-all.ts`): 251 in-stock YGO
  products sat in sets older than `groupMaxAgeMonths`, and their pages would otherwise 301 to a set or hub, not a twin.
  The focus still decides what gets a page (one store in stock). `tests/merged-sister-groups.test.ts`.
- YGO Compare leaves `sisterSites`, the advertise packages and the hold on Yu-Gi-Oh! type hubs (`NOINDEX_TYPE_HUB_LINES`
  is empty: those hubs were held out only because YGO Compare ranked for them).

## 2026-12-09: YGO Compare's guides moved here

Ten of YGO Compare's eleven guides now live here under their own slugs (`src/content/blog/ygo/`), so ygocompare.com can 301
each one to the same guide (the Bandai pattern of 2026-11-26). Copy edits only where this site differs: no eBay price is claimed
(eBay is a search link here), single-card checks point at `/singles/yugioh`, sealed links at `/games/yugioh/<type>`, and each
guide links another guide and a tool (`tests/guides-data.test.ts`). The Black Friday 2026 guide was not moved: it 301s to
`/black-friday`.

## 2026-12-09: TCG Prices gets its own eBay pass on FigureCompare's spare calls

Owner, 9 Dec: "also lets give tcgprices the spare quota from figurecompare after we update it - make tcgprices hold the account
deletion thing". This reverses 2026-11-14 ("eBay: links only"; no keyset on this site), by the owner's own ask. FigureCompare was
paused on 9 Dec and the second account's keyset ("API4") moved its Marketplace Account Deletion endpoint here; WargameCompare is
the only other user, once a week (Mondays, up to 2,500 down to eBay's remaining minus 300).

- The import's dormant eBay pass (inherited from YGO Compare's engine) is switched on by secrets + `TCGPRICES_EBAY_DAILY_CAP` (the
  owner's PowerShell script). Budget in `lib/import/ebay-budget.ts`: a Pacific-day count (was UTC), at most 4,600; eBay's live
  remaining never below 300; on a Pacific Monday or Tuesday, until Wargame's `data/ebay.json` shows a day this week, 2,800 more held
  for it (a hold day spends at most 1,900, so Wargame's 2,500 + reserve always fit); at most 35% of the day per run (four runs).
- Order: `planSealedCoverage` (US first, every market's due pairs by value × demand × overdue) now with real demand: buy clicks
  (28 d + 2 × 7 d) and a tenth per product-page view from `data/demand.json`.
- Shown: the eBay offer from our own state only, at most 26 hours old (DexCompare's listing bound), within `ebayTrusted`, with
  postage. Pinned first as an Ad row; never the cheapest (the methodology promises no affiliate row is), never a store, a
  "Cheapest in" box, an alert, the feed or JSON-LD. The summary's `e` field (each market's cheapest live eBay listing) now feeds
  the eBay ad tiles. No fresh listing: the old tagged search with our labelled estimate.
- `lib/no-ebay-prices.ts` became `lib/ebay-prices.ts`: the ops check "eBay prices" is red for an eBay row with no pass of ours,
  no postage or past 26 hours, or a pass over its cap.

## 2026-12-09: the API4 keyset's eBay account-deletion endpoint lives here

- Owner, 9 Dec: FigureCompare is paused, so the Marketplace Account Deletion endpoint of its eBay keyset (API4, the second
  eBay account, shared with WargameCompare) moved from figurecompare.com to `https://tcgprices.app/api/ebay/account-deletion`.
  The route was already here (the engine's); `EBAY_VERIFICATION_TOKEN` was added to Vercel Production by the owner's script and
  went live with an urgent release. eBay's portal holds that exact URL; its test notification passed.
- Review (Fable, same day): eBay's real notices, about one a minute, get 200 here; the project has no firewall rule that
  could challenge them. Two gaps closed: nothing watched the endpoint, and nothing said the route must never move. So the ops monitor has a red check "eBay account-deletion endpoint" (the challenge answers with a hash, a notice gets
  200), and CLAUDE.md and the route say why it must stay.
- The endpoint reads and stores nothing. It serves the whole keyset: this site's own pass (the entry above) and WargameCompare's.

## 2026-12-09: Long price lists: the cheapest ten, then the tools (ported from DexCompare)

Owner, 9 Dec: "some items have 100+ price rows … optimise and allow users to filter whilst keeping our eBay, Amazon and TCGplayer ones
visible". DexCompare measured it (88% of its buy clicks on products with 50+ store rows); here 1,859 products have 13+ offers across
markets and one has 403. Same rules as DexCompare's entry (`lib/row-filter.ts`, `components/RowFilter.tsx`), drawn in `PriceTable`:

- On the full page only (not the quick view's 10-row cap, not compact lists), a table with 13+ store rows (`FOLD_FROM`) shows the
  pinned eBay, TCGplayer and Amazon rows untouched, then a tools bar (Find a store, In stock on by default, Free shipping where a
  store's shipping is known to be free, and "N in stock · low to high"), then the cheapest ten in-stock stores and "Show all N".
- The In stock chip replaces the "Show N out-of-stock listings" fold on those tables; sold-out stores are "+ N stores sold out or not
  checked". Paid rows and stale TCGplayer rows are never filtered. Row order, Best price and Ad tags are unchanged.
- One `rows_tool` Vercel event a visit per tool (a = all | find | stock | free | closed).

## 2026-12-09: Old singles TCGplayer links answered at the edge

The owner's Vercel check (9 Dec) found 26K requests in 12 hours to `/singles/out/tcgplayer`, the retired singles app's redirect.
No page of ours has linked it since 8 Dec, and robots.txt already disallows it, so these are crawlers that ignore robots.txt
following old copies. A link to a TCGplayer product (`u=https://www.tcgplayer.com/product/<id>…`) is now a `next.config.js`
redirect: Vercel's router answers it with no function, straight to TCGplayer's own page, untagged. A bot never counts as an
Impact click, and a person still reaches the product. Other links still go through the route, which no longer carries the
110 MB of card data (`outputFileTracingExcludes`). Card pages already have a one-day CDN header. They miss the cache because
every production release clears it (about five a day) and crawlers walk more than 100,000 card URLs once each. Fewer releases
would raise the hit rate, but that conflicts with the price-freshness rule, so it is the owner's call.

## Phone ads at the top, in the first screen (2026-12-10)

Owner: "Mobile phone ads for our websites must be near the top … not near the bottom … should appear without having to scroll."
The phone TCGplayer strip of 2026-12-08 sat under each page's content, so phones saw it only after scrolling. Below md (768px) a
compact 116px row now sits at the top of every page, under the header (`PhoneTopAd`): the same rails' sealed picks, most popular
first, small Ad label, rel sponsored through /go under `<page>-phone-tcg-top`, height reserved in the server HTML (CLS 0), never
fixed, TCGplayer only. The lower strip now starts at md, so a phone sees one TCGplayer block. Placement only, no copy or URL change
(Google's spam update runs to about 22 Dec). Read with the 22 Dec phone read: `-phone-tcg-top` clicks per 1,000 phone visitors.

## 2026-12-11: The logo's address carries its version (Bill's phone still showed the cube)

Bill's phone showed the old blue cube on 11 Dec, two weeks after the hand of cards shipped (2026-11-28). The live file was right;
the address was the problem. `/icon.svg` is Next's app icon (`src/app/icon.svg`), which Next serves as `public, immutable,
max-age=31536000`, and the header's `<img src="/icon.svg">` had no version, so any browser that loaded the cube kept it for a year.
Every place that names the logo (header and footer mark, JSON-LD, manifest) now uses `LOGO_SRC` (`/icon.svg?v=<first 8 of its
SHA-256>`, `src/lib/logo-src.ts`); `tests/logo-src.test.ts` fails when the icon changes and the version does not. The unused
`public/app/apple-180.png` (still the old glassy cards) is now the same picture as `src/app/apple-icon.png`.

## 2026-12-11: Free listing, paid Store spotlight on all eight card sites

Owner (card, 11 Dec): stores that ask to be listed are listed free (after the usual checks) and asked for a link back; the one
paid extra is the Store spotlight, now on all eight card sites together (DexCompare, MTG Compare, OP Compare, RiftCompare,
TCG Prices, Lorcana, Gundam and Cyberpunk Compare), US$49 per four weeks after four free weeks, same price as before. No
one-time listing fee: "stores pay to be included" would need its own disclosure and would cut coverage. Paying never skips a
check, the box is labelled Ad, sits under the price table, never changes the order and is never called the cheapest. The
List your store page now says so (free listing, three months of trading, a shop we can read, link back within 14 days, the
Spotlight and its form), and the how-we-make-money copy names the Spotlight. RiftCompare's shared service
(`lib/sister-ads/spotlight.ts` `SPOTLIGHT_SITES`) holds the list; every site's box is the same `StoreSpotlight.tsx`.

## 2026-12-11: One-off Premium passes on the Premium page, and no trial copy left

Owner (11 Dec): "once-off premium access, like one day premium access for like $1 … 1 day access, 1 week access … like gym
memberships … on all of our compare websites", and no trials on any subscription. The shared Premium service (RiftCompare
DECISIONS.md, same date) now sells a Day Pass US$0.99, a Week Pass US$2.99 and a Month Pass US$6.99 to every member not on a
subscription: one Stripe payment each, never renewed, time added to the end of what is left. Here `PassOffers.tsx` draws the
passes the service sends (title, price, line), so a price changes only there: signed-in members get their own list from
`/api/sister-premium/status`, signed-out visitors the public `/api/sister-premium/passes` and a "Sign in to buy" button. A
member whose Premium is a pass (`source: "pass"`) sees "Your Premium pass", the end and the time left, no Manage billing
(there is nothing to bill), and can add time; a cached membership stops the minute its end passes (`stillActive`). The plan
notes no longer say "after your 14 free days": checkout has charged at once since 3 Dec. The funnel event keeps its name
`premium_trial_click` so the reads stay comparable.

## 2026-12-11: A pass holder can subscribe from the member card, and a repeat purchase shows its new end

Review of the one-off passes (same day). The shared Premium service always let a pass holder subscribe, but the member card had
no button for it: it now offers "Subscribe for US$4.99 a month or US$39.99 a year" under "Add more time". After paying while
already Premium (more pass time, or a plan), the page reloaded at once on the cached end and could show the old one for up to an
hour; it now waits for the new end or source. A cache written before the `source` field is asked again, as the comment said.

## 2026-12-11: Profiles get your own photo, a cover, a favourite game and a completeness bar

Owner, 23:01 UTC: "I think we should make accounts and profiles more appealing on the websites - like the option to choose a photo
etc." Drawn avatars and self-ticking first steps already existed (2026-11-30), but 77% of accounts set up nothing. Added to the
shared account and the profile card on Rift, Dex, MTG and TCG Prices (`lib/profile-extras.ts`, the same file everywhere):

- **Your own photo.** The browser crops it to a 192 px square and encodes WebP (JPEG where it can't), usually 3-15 KB, and sends a
  data URL to `/api/community/avatar` with `pick: "upload"`. The server takes only a base64 WebP or JPEG whose bytes really are that
  format, under 60k characters (`checkAvatarUpload`), and keeps it in `User.avatarImage`. It is shown ONLY to the member (their
  profile and their header, which read it from localStorage), so it needs no moderation. Picking anything else deletes it. The
  session (`lib/auth.ts`, `/api/me`) never selects it, so it adds nothing to every request. If a page ever shows one member's
  picture to another, an uploaded photo must not appear there without review.
- **Cover, favourite game, "I'm a…".** Picks from fixed lists (8 covers, 13 games, 8 collector types), never free text, through
  `/api/community/profile`; the game and type show as chips under the name.
- **"Your profile is N% done"** with the next thing to add and a "Finish my profile" button, until all five parts are set; then
  the new "Profile complete" badge. Nothing opens by itself.

## 2026-12-11: The Premium plan card, its passes and the price-rise note are on the first screen

- **Owner, 11 Dec:** "the actual prices and plan and note that premium is increasing is at the very top so people can see it
  without scrolling … there should also be one off passes - it should look like how riftcompare does it"; "could be another
  tab here that says one off passes, and also have the note that premium is increasing soon there".
- **The card** (`PremiumPanel`): the price-rise note first (`PriceRiseNote`: Premium rises to US$5.99/month or US$49.99/year
  for new subscribers on 1 January 2027, the shared service's decision of 8 Dec, RiftCompare DECISIONS.md; hidden from the
  cutover, 31 Dec 13:00 UTC, on), then the tabs **Monthly / Yearly / One-off pass**, the price, the button, a "or a one-off
  pass from US$0.99" link to the tab, then the features. `?plan=passes` opens the tab (the way back from signing in to buy).
- **The passes** (`PassOffers`) are stacked rows, name and length on the left and one button carrying the price on the right:
  the three side-by-side cards squashed the price into the name and the button into three lines in the card's column.
- **The page** puts the card beside a short title on a desktop and straight under it on a phone; the sentence, features and
  comparison follow it. A member still sees their own card. No trials, passes never renew, Premium keeps ads, the cheapest
  price is never paywalled.

## 2026-12-12: Premium page review fixes (the plan stays on a phone's first screen; the card follows the price rise)

Review of the 11 Dec change that put the plan card, the passes and the price-rise note at the top of `/premium` (owner: "at the very top so people can see it without scrolling"), run at 390px and 1440px.

- **The phone top ad strip is off on `/premium`** (`PhoneTopAd`): at 390px it sat above the plan card and pushed the price and the button off the first screen. Every other page keeps it (owner, 2026-12-10).
- **The plan card shows the new prices from the rise** (`usePremiumRisen`, `PLANS_RISEN`): from 31 Dec 2026 13:00 UTC the shared Premium service charges a new subscriber US$5.99 a month or US$49.99 a year, and the card kept saying US$4.99 and US$39.99 ("−33%") once the note had hidden itself. It now reads US$5.99, US$49.99, US$4.17 a month, "−30%" from the same instant. Still to do before then: the other places that spell the old price (`PREMIUM_PRICE_LINE`, the account hub line).

## 2026-12-12: the takeover test (eBay + TCGplayer pop-up), 12-17 Dec

Owner, 12 Dec: "Can we add the intrusive ads test on tcgprices too with both eBay and TCGPlayer prices pls … And deploy urgently". The twin of
MTG Compare's eBay takeover and DexCompare's TCGplayer takeover (11 Dec), with both partners in one full-screen pop-up
(`components/Takeover.tsx`, rules in `lib/takeover.ts`, tiles from `/api/takeover` = `card-ads.ts` `takeoverPool`). A deliberate exception
to the 3 Dec "pop-ups off" and the one-prompt-a-visit rules for this test only.

- Opens 4 s into a visit's first page, 1.5 s into later due pages; every 2nd page after the last show, again 50 s after a close on the
  same page, never within 30 s of a close, 8 a visit at most. Close locked 5 s, then always closable (✕, Escape, outside, "No thanks").
  Never while typing, over another dialog, in a background tab, in the Android app, or on premium/account/cart/checkout/form pages.
- Tiles: eBay and TCGplayer taking turns (eBay first), 8 at most: the product on the page (or the last one viewed), its set, then the most
  popular sealed (rail order). eBay = the import's own listings (no new eBay call), the visitor's market else eBay US, labelled so;
  TCGplayer = market price, ≈ the visitor's currency outside the US. Links through /go `from=takeover-ebay` / `takeover-tcg`.
- Same code for every visitor and crawler (no cloaking). Risk told: Google's interstitial demotion on phones; the site is already demoted.
- Off: `TAKEOVER_ON = false`, `CORE_QUIET = true` (the core-update switch turns it off too), `NEXT_PUBLIC_TAKEOVER=off`, or the clock
  (17 Dec 2026 02:00 UTC + `PAUSED_HOURS`). Read: event `takeover` (k=shown/close/click/next/empty, v=1), buy_click from=takeover-*,
  EPN customid / Impact subId `tcgprices-<mkt>-takeover-*`, against 7-11 Dec and RiftCompare (control) over the same days.

## 2026-12-12: Count Penny's taps; switch off the cart Add button

Owner, 12 Dec ("Go ahead I'll take your recommendations", on the what-works audit). Penny (components/MascotGuide.tsx) had
`data-cta="mascot-example"` but nothing read it; each example tap now sends `mascot` {k: tap}, read on 19 Dec against home-page
visitors, and she is removed if fewer than 2 in 100 tap her. The cart "Add" button is off (`CART_ADD_ON`): about 130 adds and 60
checkouts in 30 days across five sites and a flat A/B; lines already saved still show on /cart.

## No pop-up ads for Premium members (owner, 2026-12-13)

A paying member wrote in, angry that a TCGplayer pop-up kept coming back. Owner: Premium members (plans, passes, lifetime and
granted Premium) never get a pop-up ad. `NoPopupsForPremium` wraps every pop-up surface (the takeover tests, the sale / eBay
pop-up card, the deals pop-up, the floating phone dock) and renders it only once the browser knows the visitor is signed out or
free. Price rows (eBay, Amazon, partners) and the in-content ad block still show to everyone: the 2026-12-02 "Premium sees all
ads" rule now excludes pop-ups. /premium lists "No pop-up ads". Ad test reads (takeovers, pop-up arms) now exclude members.

## Last-minute Christmas gift guide across the games (owner, 2026-12-14)

Owner: "position our sites with a good draw in strategy for last minute christmas gifts". The home's gift card pointed at the
Yu-Gi-Oh! gift guide, one game of 31. New post `/blog/last-minute-trading-card-gifts-christmas-2026`: the products people opened
and clicked most this week across the games (demand.json and the sister sites' reads), each in stock at dozens of stores on
13 Dec, by budget, with live price tokens; the carriers' own last send dates (`lib/xmas-delivery.ts`, the same data file on
Rift, Dex, MTG and OP: USPS, Canada Post, Royal Mail, Australia Post, NZ Post, read 13-14 Dec 2026) and "too late to post?"
(local stores, TCGplayer's emailed gift card, the Boxing Day page). From 14 to 24 December the home card links it and reads
"Last-minute gifts and send-by dates"; outside that window it is the Yu-Gi-Oh! guide as before. Carriers' posting dates,
never a promise a store delivers in time.

## 2026-12-13: Meta AI's crawler is allowed; every AI assistant's visits are counted

Owner, 13 Dec: "we need to get visitors from gemini, claude, muse, grok, etc. as well". Vercel's referrers (28 days to 13 Dec, all
sites) show ChatGPT far ahead, then Meta AI (l.meta.ai, ~32 visitors), Perplexity (~30), Gemini (~10), Claude and Copilot (1 each),
Grok none. Every site had blocked Meta's crawler (meta-externalagent) for cost since 2026-10, yet Meta AI, and its Muse agent
(Sept 2026), was already sending visitors. It now reads everything except the singles long tail (`/singles/`, each fetch a billed render); sealed product pages (`/card/<slug>`) are open to it; meta-externalfetcher reads every page. `lib/ai-referral.ts` also counts Duck.ai, Poe, Kimi, Qwen, Doubao and Manus. `tests/robots-ai.test.ts`.
Grok fetches with ordinary browser strings, so robots.txt neither helps nor blocks it; Claude's search reads Brave's index; Gemini
and AI Overviews read Google's; Copilot reads Bing's. Those are worked on through search, not robots.txt. Bytespider stays blocked.

## 2026-12-14 — Singles scanner: name-only picks show 36 pictures (port)

Port of tcgsinglesdb's "Scanner: a name-only read shows 36 pictures" (same date): `src/lib/singles/zone/scan/match.ts` stays
byte-identical to tcgsinglesdb's `src/lib/scan/match.ts`. A name read with no number offers up to 36 printings, a promo code
read as the set code is tried as the number, and the pick screen asks for a closer scan on a name-only pick. Pokémon stays
`scan: false` here until its eval passes.
Yu-Gi-Oh! passed the same day's re-run (97.3% found, 0.14% wrong; tcgsinglesdb scan-eval/verdict.json) and is switched on here too. Pokémon still fails (93.0% / 1.2%).
## 2026-12-14: Singles set pages open with the set's cheapest sealed, then its chase cards

The owner said yes (14 Dec) to the untapped-demand research (item 8: 30th Celebration first, with a chase-cards header and the
cheapest box/ETB on top), merged with the competitor teardown's "chase-cards page per set" idea. Rather than a new page type (TCG
Prices is still recovering, and the December core update is announced), every existing singles set page now opens with:
`SealedQuickBuy` for up to three of the set's booster box, Elite Trainer Box and bundle that are in stock (one of each kind first,
most widely stocked first, so a one-seller club two-pack never pushes out the ETB every store sells; `lib/singles/set-sealed.ts`),
found by the singles set's TCGplayer group id = our set id, never by title, linking to our own sealed pages, clicks tagged
`singles_set_sealed`; then "<set> chase cards", the eight dearest cards with one line naming the top card and how many are worth
US$20 or more. Title, h1, canonical, robots and URLs are unchanged. Page 1 only. `tests/singles-set-sealed.test.ts`. The singles
import (Specifxx/tcgsinglesdb) puts 30th Celebration first in Pokémon's release queue once the 15 Jan hold lifts.
## 2026-12-14: Singles leave the sitemap; card pages need a store in stock; the impression guard always runs

Free SEO audit (14 Dec, owner asked for the findings to be fixed): 60,307 released single-card URLs were 93% of our sitemaps,
the whole property earned 5,453 Google impressions in 90 days, and the singles section was not among its top 18 page types. A
card page with no store row is TCGplayer's own card text and market price: the scaled, thin pattern core updates demote.
- `SINGLES_CARDS_IN_SITEMAP = false` (lib/singles/cards.ts): no card URL in any sitemap. Old card sitemap files answer an empty
  list, never a 404.
- A card page is indexable only when released (`ix`, US$1+) AND a US store has it in stock today (`singleInGoogle`, store.ts):
  about 1,422 of 60,310. A singles set page is indexable only while it holds such a card (`setInGoogle`: 342 of 2,316). Every
  other page stays live, `noindex, follow`. Same move as MTG Compare's card pages on 2026-12-10.
- Impression guard (scripts/gsc-weekly.ts): every noindexed product AND set page with more than 10 impressions in 28 days goes
  in `data/gsc/restore.json` every week. The old rule only restored after a 25% weekly fall, never fired, and left the top
  impression set page (/sets/promo-cards) noindex. The sister rule still wins: the top product page,
  /card/unova-heavy-hitters-premium-collection, is Pokémon and stays with DexCompare (DECISIONS.md 2026-11-18).
The Dec 2026 core update was still pre-announced (not rolling) when this shipped, so no freeze applied.
## 2026-12-14: The Booster Box Index, the same box in seven countries (owner's card: "Page on TCG Prices, then pitch")

A press and backlink asset from the untapped-demand research (item 10): what the SAME booster box costs at independent stores
in the US, Canada, the euro area, Singapore, Australia, the UK and New Zealand. One frozen edition a month at
`/booster-box-index/<yyyy-mm>`; `/booster-box-index` is the stable URL press links to and shows the latest
(`lib/box-index.ts`, `lib/box-index-store.ts`, `scripts/box-index-edition.ts`, `data/box-index/<id>.json`,
`components/box-index/BoxIndexEdition.tsx`, `tests/box-index.test.ts`). Edition 1 (2026-12): 69 boxes, US = 100: CA 99, EU 104,
SG 104, AU 109, UK 119, NZ 122; with the national VAT/GST out UK and AU are about 99 and NZ about 106.
- **The one conversion on the site (owner, 2026-12-14).** The open data and The Spread never convert (18 Nov council). The index
  must, to compare countries: "≈ US$" at the ECB reference rates frozen in the edition, always beside the store's own local price,
  and only on the index pages (the test fails if another file imports `lib/box-index`). Never a product page, tile, best price,
  deal, feed or JSON-LD.
- **Same product, stores only.** One TCGplayer product id; the cheapest in-stock store price, no pre-order, stale, eBay, TCGplayer
  or Amazon row. New Zealand (no TCG Prices market) is read from DexCompare's and MTG Compare's offers by the TCGplayer photo id,
  the sisters rule. A listing whose link names a half box, 18 packs, a case or another language is refused, and a box with any
  price outside 60-167% of its own seven-market median is left out. Only boxes priced in all seven markets count.
- **Tax and thin markets are said on the page:** UK/EU/AU/NZ/SG prices include VAT/GST, US/CA are before sales tax; NZ and SG
  usually have two or three stores per box.
- Cut by hand once a month after a data release (`SISTER_DIR=.. npx tsx scripts/box-index-edition.ts --id yyyy-mm`); the script
  refuses to overwrite an edition. No outreach until the owner has read the pitches.
- Found while building it, still live on product pages: a half box (Delta Reign, SG), an 18-pack box (Pitch Black, SG), a German
  18-pack display (Paradox Rift, EU) and a Chinese edition (Riftbound Origins, EU) filed under standard box ids. Not fixed here.
## 2026-12-14: Collector 2026 Wrapped on My collection

Owner, 14 Dec ("ok lets do it", untapped-demand research, test 7): a "2026 Wrapped" share card, live 18 Dec to 5 Jan, for Instagram
stories, Discord and Reddit. `/collection/wrapped` is a static, noindex shell like `/collection`: `lib/wrapped-collection.ts` reads the
visitor's own collection in their browser, valued exactly as `/collection` values it, and `lib/wrapped-card.ts` (the same file as
RiftCompare's) draws a 1080×1920 story there. Nothing is sent to us; the picture leaves the phone only when they share or save it.
Prices are never converted, so the card uses the one market holding the most units; sealed products carry no game, so "favourite
game" counts single cards only. A persona is picked from their own numbers; a stat with no data is left out. Outside the window the
page says so and never 404s; `?preview=1` opens it early for a check. `/collection` shows a "Your 2026 Wrapped is ready" link only in
the window. Events: wrapped_view {state, from}, wrapped_share, wrapped_save, wrapped_cta, brag_share {kind: "wrapped"}; links carry
utm_campaign=wrapped-2026. Read 6 Jan.

## 2026-12-15 — Winners from all our card sites on /giveaway

Owner (15 Dec): one central list of every giveaway winner, on every site, linking each site's giveaway. /giveaway gains a section from
RiftCompare's /api/giveaway/winners (every site's winners and open rounds); the links to our other sites live only in that section,
nofollow. Winners are named only after they claim and say yes ("Winner drawn · prize on its way" before).

## 2026-12-16: Amazon card-care picks in the quick view

Owner, 16 Dec: "we need some more amazon links on riftcompare quickviews and our other sites". The card-care picks (sleeves,
toploaders, holders, binder, deck box: exact product-name searches, the market's own tag, an Ad label, the Associates statement,
no price, US/UK/CA only) now also sit in the quick view, under the price rows, never on a pre-order. A quick view is opened by the
visitor for that one product, the case the owner accepted for the Amazon row on 2026-11-06 (Associates Participation Requirements
(o), products closely associated with the page); uninvited pop-ups, strips and the phone dock still never carry Amazon. The quick
view has its own placement and sub-tag so its clicks read apart from the product page's. Read the placement's clicks 23 Dec and
30 Dec; remove it if under 20 clicks a week.

## 2026-12-16: A/B v1: a "View deals" button on every tile that can be bought

Owner, 16 Dec: "research and implement more revenue boosting A/B tests". The tile here is a bare card (2026-11-13: the whole card is
the link). On DexCompare and MTG Compare the same question (h1) was settled in three days: a visible "View deals" button on the tile
took buy clicks per visit from 6.5% to 17.3%, and shipped there on 11 Dec. v1 (lib/xp.ts, 18 to 31 Dec, sequential) asks it here: b =
the button under the tile's price (it opens the same quick view), a = today's tile. The button is in every visitor's HTML with
`hidden`, as a plain span (no client component per tile); `XpSeenIf` in the root layout counts the exposure on any page that drew one.
Goal buy per visit, then paid. If b wins it ships as the tile; if not, the bare tile stays.

## 2026-12-16: the takeover stays on to 16 Jan 2027

Owner, 16 Dec: "apply the optimal recommendation to all our other sites too … All sites should have popups", "deploy these urgently",
"Turn them on - the core update is not important". The 12 Dec takeover (eBay and TCGplayer tiles taking turns in one sheet) was to end
17 Dec 02:00 UTC; it now runs to 16 Jan 2027 with DexCompare's and MTG Compare's second run, unchanged except events v=2. Each show
already carries both partners, so the click's `src` and the per-partner tags (`tcgprices-<mkt>-takeover-ebay|tcg`) read the split.

## 2026-12-16: Game type hubs say the in-stock range under the h1

The first read of where AI assistants send visitors (RiftCompare `/api/demand/tcgprices?audit=1` `aiPages`, 16 Dec) puts game
type hubs among TCG Prices' top AI landing pages (`/games/pokemon/booster-pack`: 44 visits in 28 days), but their one real-data
answer ("How much is a Pokémon booster pack?", lib/game-answers.ts) sat under a 64-product grid. Assistants quote the first dated
sentence with a price and a store. Now the hub shows that answer's in-stock sentence (`QA.lead`) under the h1, after "Prices
checked <day the import ran>" (`meta().updatedAt`). Store prices only, as before (`usStoreLow`: never TCGplayer, eBay, Amazon or
a pre-order). Title, meta, h1, URL and the FAQ below are unchanged. `tests/game-answers.test.ts`.

## 2026-12-16: /sealed/tin held out of Google

Page scorecard 2026-12-14 (verdict noindex): the cross-game /sealed/tin hub ranked 30.9 with no clicks, and each game's own tin hub serves the query. `NOINDEX_SEALED_HUBS` (lib/hubs.ts) sets it noindex,follow and drops it from the sitemap; the page and URL stay live. Other cross-game type hubs unchanged until their own scorecard row.

## 2026-12-17: the winter look, tested (wt1)

Owner, 17 Dec: the sites look dull for the winter festive season ("light blue and snowflakes ... we need to be constantly changing
until we optimize"). This reverses the 8 Nov "no snow, no palette swap" rule for a test only. `wt1` (lib/xp.ts, 18-31 Dec, sequential)
gives half of visitors a winter look, stamped on <html> as `data-xp-wt1` by the boot script before first paint: ice-blue surfaces by
day and midnight blue at night (only --bg, --surface, --raised, --line), a soft glow, a light CSS snowfall and a few still snowflakes in
the top band of the page (pointer-events none, still under reduced motion), and Penny in a hat and scarf. Prices, buttons, the
best-price mark, paid rows and every size are untouched (tests/winter.test.ts). Shared block `winter-wt1` in globals.css, the same on
DexCompare, MTG Compare and TCG Prices. Goals: buy clicks per visit, then `deep` (a second page in the visit, the opposite of a bounce),
sign-ups and returns. It ends on 1 January by itself; a new-year look follows on its own.
## 2026-12-17: TCG Prices Data: a paid data product on top of the open data (one-month test)

Owner, 17 Dec: sell our price data like Pricempire's paid API; if nobody buys in a month (read 17 Jan 2027), remove it.
Owner's prices: Free / Analyst US$19 a month / Pro US$79 a month / reports US$15.
- **What is sold:** `data/store-lows` (stores only, already excludes eBay, TCGplayer and Amazon), as a labelled daily series
  per product and market (`lib/data-product/`). Same rules as the open data: no store names or links, never converted, the
  TCGplayer product id only as the join key. Never `data/history` (TCGplayer's price), never anything about a person.
- **Spikes (owner: "some of our prices are not right"):** a day under 60% or over 167% of the median of the 15 days around it,
  gone within three days, is flagged `spike`: raw kept, clean null, never replaced with a guess (`clean.ts`,
  `tests/data-product.test.ts`). A move that holds is kept. Out-of-stock days are flagged too.
- **Free tier:** the existing CC BY files plus `/api/data/v1/products.json` (static). **Keyed** (`/api/data/v1/history/<id>`,
  `/export/<game>` gzip CSV, `/export/all` Pro, `/report/<id>`, `/me`): `private, no-store`, a fair-use count per key per
  instance (approximate on purpose).
- **Keys:** RiftCompare signs them after Stripe (TCGEmpire `lib/data-api/`); this site verifies the EdDSA signature against
  RiftCompare's JWKS and checks RiftCompare's live-plan list (`keys.ts`). No secret here, no database.
- **Pages:** `/data/pricing`, `/data/docs`, `/data/welcome` (noindex, claims the key in the browser), `/data/reports` and
  `/data/reports/<id>` (free preview, CDN copy a day; the paid part loads in the browser with the pass or a saved key).
  A link from `/data` and the footer.
- **Honest depth:** store-lows starts 16 Nov 2026, so history is about a month at launch and grows daily. Nothing back-filled.

## 2026-12-17 — f1: paid rows first, the cheapest store, then "Compare N more stores" (A/B)

The owner (17 Dec): "we want ... 80% of the buy clicks to be on eBay or TCG Player or Amazon ... if we aren't achieving that ... we're
giving the other ones too much room". 3-16 Dec (Vercel buy_click) 305 of this site's 573 buy clicks (53%) reached a paid row; the
store rows from the table's third position down took the rest.

xp test f1 (`lib/xp.ts`, `components/PriceTable.tsx`), 18 Dec 2026 to 1 Jan 2027, 50/50. Arm "fold": every price table (product page,
singles, quick view; not the compact pre-order lists) shows the paid rows (eBay, TCGplayer, Amazon), then the FIRST store row (its
price, badge and button untouched: the cheapest price is never hidden), then "Compare N more in-stock stores", which opens the rest, the
filter bar and "Show all" in place. Arm "off": today. Nothing is re-ranked, renamed or restyled; every row stays in the HTML. One tree
for both arms: the xp boot script now also marks `<html data-xp-<id>="<arm>">` before the first paint and globals.css hides `.f1-rest`
in the fold arm, so there is no layout shift. Exposure: a table with stores to fold drawn (`xp f1:<arm>:seen`). Goal: paid clicks per
visit, guard buy; RiftCompare's reader line f1 (pooled with DexCompare and MTG Compare), sequential, first look 21 Dec. Checked
locally on a 130-store product: off 13 rows; fold eBay, TCGplayer, the cheapest store and "Compare 128 more in-stock stores"; open 13.

## 2026-12-17 — Wrong cheapest sealed: other-language editions and a store peer guard

The Reddit batch found One Piece OP-16's box at US$100 (Galactic Gamez's "OP16 Loyalty Box") and OP-18's at US$94.99 (a Japanese
box, "The World's Strongest Warriors OP-18 J") as the cheapest here, from OP Compare's data, against US$165+ at every other store.
OP Compare's matcher is fixed at the source (OpCompare 438, 439). Here, for every game:

- `wrongProductReason` (`lib/import/wrong-product.ts`) now refuses any sister row whose title or handle `isForeign` reads (it
  already did for a few German and French words), Bandai's "J" after a set code, and a handle ending in "fr", "vf" or "jp". Not for
  a line whose catalogue is itself in another language (`NATIVE_LANGUAGE_LINES`: Pokémon Japan), whose boxes ARE the Japanese box.
  138 rows on the 17 Dec data (French Lorcana, Spanish and Chinese Pokémon, French and Japanese One Piece).
- `underPeers` (`lib/import/sanity.ts`, step 2a of `import-all.ts`): a store row under 65% (box, display, case by name) or 50%
  (other) of the median of the other in-stock stores in its market, with three others to judge by, and under 75% of TCGplayer's
  market when it has one, is dropped. The market condition keeps old stock at its shelf price (the peers alone dropped ~280 such
  rows). 107 rows on the 17 Dec data. Only refuses.
- Follow-up the same day: Magic's "Traditional Foil" is a finish, not Traditional Chinese, and a title that says English in any
  shop's language ("Englisch", "Inglés", "(EN)") is not refused for a language word in its handle (a shop's copied listing). The
  second applies to the 2026-12-14 German and French words too: MTG Compare's "… Commander Deck Englisch" rows were refused for a
  "deutsch" in the handle.
## Flagship sites link each other from the home page (owner, 2026-12-17)

Bill: "our flagship website should have some really, really strong links to each other … like Dex Compare on the homepage, somewhere
near the top … also play MTG, check out MTG Compare", and the same between RiftCompare and OP Compare. This reverses, for the five
flagship card sites' home pages only, the 2026-11-19 core-update pass that left `/our-sites` in the footer as a page's one family link.
`FlagshipSisters` draws one thin row of chips under the hero ("Also play Magic? **MTG Compare** →"), one sideways row on a phone, so
nothing paid or priced moves off the first screen. Picks: Dex → MTG, OP, TCG Prices; MTG → Dex, Rift, TCG Prices; Rift → OP, Dex,
TCG Prices; OP → Rift, Dex, TCG Prices; TCG Prices → Dex, MTG, Rift, OP. Why home pages only: a block on every product, set or browse
page is the sitewide mesh Google reads as a link network; one block on five home pages, with anchors that say what each site is,
is a recommendation. Card side only (two-sides rule), plain followed links to each site's own home, the same for Premium members,
no new URL. A click sends `cross_site_click` {from, to}; read clicks per site pair on 31 Dec 2026 and drop a pair that earns no clicks.

## 2026-12-17: a singles card page offers its set's sealed product

Owner, 17 Dec: "We really need to get our TCGplayer earnings up". About 91% of TCGplayer commission comes from sealed pages and a
sealed order earns 2-4x a single, but a visitor on a single card page (`/singles/<game>/<set>/<card>`) saw no route to the set's box.
The card page now shows "Chasing this card? Open <set>" under its price table: the set's top two sealed products (`sealedInSet`,
ranked by `setSealedPicks`), each with its cheapest seller and a compare link, the same `SealedQuickBuy` block set pages use,
click source `singles_card_sealed`. Nothing on the card's own price rows moves. Read its clicks against the card page's buy clicks on
28 Dec 2026; remove it if it earns no sealed clicks.

## 2026-12-17: the singles card page's box block puts TCGplayer's button first

Owner, 17 Dec: "Put a lot of focus on boxes and cases and try to make people click those buy links", with TCGplayer and eBay rows
first. `SealedQuickBuy` takes `paidFirst`: the button is TCGplayer's when the product can be ordered there, and a cheaper local store
in the same currency is named beside it, so the visitor still sees the cheapest price. Only the singles card page's "Chasing this
card?" block uses it; set pages keep the cheapest local store first. Same read as before (28 Dec, `singles_card_sealed`).
## 2026-12-17 — A member still sees the plans on /premium

Owner, 17 Dec: "for all our sites we should still have the prices and page home despite saying you're premium so people have
the option to change plans etc". A member saw only their membership card. Now the plan card (Monthly / Yearly / One-off pass,
today's prices) sits under it, their plan marked "Yours" (read from the shared service's `api/sister-premium/plan`). A member
checkout would refuse never gets a checkout button: their plan reads "Your current plan", a monthly plan gets "Switch to yearly"
(an in-place Stripe update through the same route, never a second subscription), anything else opens billing. A pass holder,
whom checkout accepts, keeps the ordinary buttons and the price-rise note; nobody already paying sees that note. Passes a member
cannot buy show as prices only. `tests/premium-member-plans.test.ts`; RiftCompare DECISIONS.md, 2026-12-17.

## 2026-12-18: YGO Compare is a sister again (the 9 Dec merge is undone)

Owner, 18 Dec: "ygocompare was earning us money before - can we please put it back up". ygocompare.com serves its own pages again
(ygocompare: the frozen map and its 301s are reverted). Here `SITE.family.merged` is `["bandai"]`; YGO Compare is back in
`sisterSites` (family search, /our-sites, the family feed). New `SITE.family.wideSisters: ["ygo"]` keeps reading every set YGO
Compare has in stock whatever its age (`mergedSisterGroups`), so no Yu-Gi-Oh! product page gained in the merge is culled.
The ten YGO guides copied here on 9 Dec stay up at the same URLs, with their canonical pointing at ygocompare.com and out of this
sitemap (`Post.canonical`), so the two copies never compete. "Immortal Phoenix pre-order price" was written here and stays ours.

## 2026-12-18: Shared links open our page, not the marketplace (`/tools/share-link`, `/l/<id>`)

Owner: "our websites shouldn't be our only channels for TCGplayer clicks … when people share a TCGplayer link it's wrapped into our
affiliate." `lib/link-wrap.ts` reads a pasted TCGplayer, eBay or Amazon link; `/l/<tcgplayer id>?s=<surface>&f=<site>&w=<words>`
302s to our `/card/<slug>` (our product ids are TCGplayer's) or, when we don't carry it, `/search?q=<words>`, tagged
`utm_source=wrap&utm_medium=<surface>`. It never redirects to a marketplace and never off-site, so it is not an open redirect.
- Why not wrap straight into our Impact/EPN link: eBay's Network Agreement needs written approval before others spread our tracking
  links (3.C "Agents"), bans middle-server redirects that hide the referrer (Exhibit A 3.4) and bans rewards for a click (Exhibit A
  2.1); TCGplayer's Partner Guidelines bar "ways not intended". A link to our own page is ours to share. Direct tagged links stay
  only in posts we make ourselves. Coordinator took the recommended card option ("Our compare page"), 18 Dec.
- Tracking: `/l` sends `wrap_visit { surface, from, matched }` (humans only: no bot UA, has Accept-Language; cross-site is
  normal here so `suspectClick` is not used). ShareArrival keeps the surface for the tab; BuyClickTracker adds `w=<surface>` to the
  /go link; /go appends `w<surface>` to the sub id (`tcgp-us-card-123-wdiscord`) and `wrap` to `buy_click_geo`, so Impact SubId1
  and EPN customid split clicks and orders by surface. The tool sends `wrap_copy { surface, kind }`.
- Giveaway points for shares may count only visits/sign-ups on our pages, never a click on a store, eBay or TCGplayer link.

## 2026-12-18: Booster boxes and cases lead the home page

Owner, 18 Dec: "Lets just change it to boxes for now and see how it performs in 7 days" (for every card site, no 50/50), and "cases
are important". The booster box row now comes first, straight under the hero, ahead of Best sellers, and each box is followed by its
own case when a store sells it (`withSetCases` in `lib/sealed-hero.ts`: the box's name + " Case", so a Collector box never gets a
Play case). Every visitor gets it; it is read as a before/after (buy and paid clicks per home visitor, 7 days after the release
against the 7 before) on 25 Dec. `tests/home-box-cases.test.ts`, `tests/minimal-look.test.ts`.

## 2026-12-18: Share links carry the member's invite code

Bill asked that people's shares earn for us; the hub's `/share` (TCGEmpire) points members at the giveaway's invite link,
`/giveaway?ref=<RiftCompare account id>`. The product pages' Share button now adds that same `ref` to its link for a signed-in
member (`lib/member-ref.ts`), with no call of its own: the code is cached whenever the giveaway API answers with `inviteUrl`
(GiveawayEnter's `giveawayCall`, also used by the profile). A friend who lands on any page with `?ref=` keeps it in the giveaway's
own key (`ShareArrival`), and it counts only when they make an account, confirm their email and enter, as before. Nothing is ever
paid for a click, and the shared link opens our page, never a marketplace (EPN Exhibit A 2.1 and 3.4).

## Bot traffic and the analytics bill: scripted browsers send no events (2026-12-18)

Owner, 18 Dec: "follow the same principle that TCGplayer uses, like their type of bot protection". Read from TCGplayer's public
responses that day: every page is one static app shell served from CloudFront (`x-cache: Hit`, the same ETag on the home page
and a product page), so a bot costs them a cache hit; prices load from separate APIs behind their own protection. Nothing a bot
does on a page touches anything billed per request. Here the closest billed-per-request line a bot reaches from a page is Vercel
Web Analytics: the 15-18 Dec billing export showed MTG 47,546 events (US$1.43) and Dex 34,871 (US$1.05) in four days, while
scraper fleets running real Chrome had already inflated MTG's visitors ~10x (26 Nov) and its ebay_pop "seen" counts.

So `<Analytics beforeSend>` drops every page view and custom event from a browser that is scripted (`lib/automated-browser.ts`):
`navigator.webdriver` is true (WebDriver/CDP automation, never a person) or the user agent names itself a crawler, script or
headless browser (Rift's `lib/bot-click.ts` list, Cubot taken out). It ONLY decides what analytics sends: no link, affiliate tag,
click, redirect or page changes, nothing is challenged, and every in-app, privacy and old-phone browser still counts
(`tests/automated-browser.test.ts`). Expect visitor, buy_click and A/B "seen" counts to drop slightly from the first release that
carries it: the drop is bots that were never people; compare tests within one side of that date.
## 2026-12-18: Boxes and cases everywhere (ranking, 80/20 holdout, tier tracking, rails, search)

Owner, 18 Dec: "boxes and cases everywhere", planned by Fable, built in one pass; Rift Compare holds the reader and the shared files
(TCGEmpire DECISIONS.md, same day).

- `lib/sealed-rank.ts`, `lib/bx-boot.ts`, `lib/bx.ts`, `lib/ad-seen.ts` are byte copies of Rift's. A case's box count only from its
  title (FaB cases are dearer per box: `caseMaths` never assumes a saving).
- The programme holdout (`bx-arm`: 80% on, 20% hold, 22 Dec-16 Jan, then 5%) boots in `<head>`; `bx-only` blocks hide for the hold.
  `buy_click` is at Vercel's 16-property cap, so the tier rides its own `buy_tier` {k, placement}.
- Side rails (`sealedRailAds`): the popular SET first, then case, box, bundle, replacing strict popularity (2026-12-08) there. The
  takeover keeps `popularSealed()` (another thread owns it).
- Search: `/api/search` also returns `lead`, the top set's case and box with a live TCGplayer price (from 22 Dec); the search box
  puts them first only for the "on" arm, so the CDN copy is one for everyone.
- Not here yet: a guide box, the case line in price lists (2 Jan), last-viewed tile, case chip.

## 2026-12-18: The Sealed Sniper posts cases that beat the single box

Owner, 18 Dec: "boxes and cases everywhere". The Sniper now also posts a case whose price per box is 5% or more under the
cheapest in-stock single box of the same set in the same market (`caseEvents`, `lib/sniper.ts`). The box is the same set's one
Booster Box whose name is the case's name without " Case" (`boxOfCase`), never a guess between a set's play and collector boxes.
The box count comes only from a number the store's own title states ("Case of 6", "6 Booster Boxes", "4 Box Case"): the
handle for the candidate, then the live `/products/<handle>.js` title must state the same count and the live price must still
beat the box (`boxCount`, `caseHolds`). One count only, 2 to 24; no number, no post. The case sits in its own TCGplayer band and
its per-box price in the box's band, so a misread count is refused. At most one case post per game a day (the 8 Dec quality
bar), a case and market once a week. `tests/sniper-cases.test.ts`.

## 2026-12-18: Boxes and cases in price alert emails (W9)

Owner, 2026-12-18: "boxes and cases everywhere". The alert feed (`/alert-feed.json`) gives a box, ETB or bundle item an optional
`c`: the id of its same-set case, itself an item of the feed (lib/case-link.ts pairing). RiftCompare's shared alert email then adds one
line under a fired box alert: the case's own lowest in-stock store price in that region and a link to its page (utm `email-case`).
No count or per-box figure is claimed; no extra email is sent.

## 2026-12-18: The case line under a booster box's prices (boxes and cases programme, W2)

Owner, 18 Dec: "boxes and cases everywhere". A booster box page whose set has its own case (`lib/case-link.ts`) gets ONE quiet line
under the price table from 2 Jan 2027 (`components/CaseLine.tsx`): "Case of N: US$X at TCGplayer (≈ US$Y a box) · Ad", or the
case's name when its title states no count (`caseCount`, never guessed). US$ because TCGplayer sells in US$ only; the server
HTML is the same for every market. It is `bx-only`, so the programme's 20% holdout never sees it and the 16 Jan read
(Rift Compare's `bx-tcgp` line) measures it; no separate A/B. A tracked /go link (placement `case-line`, tier `case`), never the
cheapest, never JSON-LD, an alert or the feed. Remove rule (plan section 10): paid clicks per visitor not up in the on arm, or
buy clicks down, by 16 Jan: remove.

## 2026-12-18: "Case available" on booster box tiles (boxes and cases programme, W7)

From 2 Jan 2027 a booster box tile whose set's case is priced or in stock (`caseFor`) carries a small "Case available" chip on
its photo's bottom corner (`ProductTile.tsx`, `.pc-chip`), `bx-only`. The tile is one link (the quick view), and a link inside
a link is not valid HTML, so the chip is a span (`role="link"`, focusable) that `BxTracker` turns into a visit to the case page
from a window-capture listener (before the quick view's own document listener). Event `case_chip` {from}. Never on a deal tile
and never in the v1 "View deals" slot. Remove (plan W7): under 10 chip clicks a week after 14 days.

## 2026-12-18: "Still looking at …?" return card (boxes and cases programme, W4 step 2)

Bill's idea in the plan: remember what a visitor looked at and show it again. From 2 Jan 2027, for the programme's "on" arm only
(`bx-only`), a sealed product page remembers itself in the browser (`lib/bx-last.ts`, localStorage `bx-last`, the last 5, product
slug, name, own-page link and photo; no cookie, nothing sent anywhere). On a later visit (the newest entry 30 minutes old or more)
the home page and the sealed type lists show ONE inline card above the grid: "Still looking at <product>?" linking its own page.
No price is claimed (a stored price can be days old; today's is one click away). Inline, never a pop-up, so it is outside the
one-prompt rule. An inline boot marks `<html data-bxl="1">` before paint so CSS reserves the card's height (CLS 0). Placement
`return-card` (ad_seen), event `return_card` on click. Remove (plan W4): under 20 clicks a week network-wide after 14 days.
The rail's last-viewed first tile (the other half of W4 step 2) is not built here: the rails draw TCGplayer's own tiles, and a
product the visitor viewed is often not among them.

## 2026-12-18: Advertising prices cut to the rate rule (owner: "way too expensive ... around $50 a month")

The copy in `src/lib/advertise/` follows RiftCompare (TCGEmpire DECISIONS.md, same date): Bronze US$1.50 per 1,000 monthly
visits, ending in 9, min US$19 (Silver 2x+1, Gold 3x+2, all nine 40% off); single listing US$19 a week; Store spotlight US$49;
shops may pay on results through their own affiliate programme. Prices only change in RiftCompare first, then here byte-for-byte.

## 2026-12-18 — TCGplayer leads: TCGplayer-first takeover, and tg1 (TCGplayer row glow)

Owner, 18 Dec: "TCG player is our biggest lever … the pop-up ads should be more focused around TCG player … the price rows should be
more focused on TCG player. Maybe TCG player can have a bit of a glow." The numbers behind it (RiftCompare /admin/earnings tags against
Vercel buy_click, 1-17 Dec, Dex + MTG + Rift + OP + TCG Prices): TCGplayer A$968 tagged from 3,457 clicks (A$0.28 a click, A$7.20 an
order) against eBay A$340 from 2,072 (A$0.16 a click, A$2.90 an order). Takeover tiles 12-18 Dec: TCGplayer A$191.56 (14 orders) against
eBay A$29.98 (4). Caveat kept in view: eBay's untagged sales (phone app taps, about A$40 a day network-wide) are not in those eBay
figures, so eBay is worth more per click than its tags say; that is why the row change is an A/B with a guard on paid clicks.
- The takeover grid is TCGplayer-led: three TCGplayer tiles then one eBay, repeating (`mergeTiles`); the label and heading name TCGplayer
  first. No Amazon, the Ad tag and the close rules are unchanged.
- tg1 (lib/xp.ts): "glow" gives every TCGplayer row a soft brand wash, a left bar and a ring on its button (globals.css, CSS only, no
  layout shift, no "cheapest" claim). The 28 Nov "no glows" design rule gives way here, for the TCGplayer row only, by the owner's own
  ask. Goal TCGplayer clicks per visit, guard paid clicks; 19 Dec to 2 Jan, sequential. Ship if TCGplayer clicks rise and paid and buy
  clicks do not fall.

## 2026-12-19: calmer pop-ups (owner)

A visitor wrote that a site of ours was "really annoying … mandatory pop up ads, with countdown timers … avoid it". The owner: "make
the pop-ups less mandatory … like 3 seconds". The takeover pop-up now locks its close button for 3 s (was 5), shows at most every
second page, never comes back on a page after it was closed (the 45-60 s same-page repeat is gone), and shows at most 6 times a visit
(was 8-12). Holdouts, Premium exclusion and the window are unchanged. Events carry a new settings version so the old and new periods
read apart.

## 2026-12-19: pb1, the phone deals bubble against the pop-up (owner)

Owner, 19 Dec: "a little bubble in the bottom left ... TCG player deals ... you can also have the three dots and you can just
dismiss that ... we shouldn't include it when we have pop-up ads ... It's either the pop-up ads or that ... do it on our flagship
websites ... make sure like it's pretty beautiful."

- **The test.** pb1, 20 Dec 2026 to 2 Jan 2027, phones (<768px) only, while the takeover runs, on RiftCompare, DexCompare, MTG
  Compare and TCG Prices. Arm `popup` (control) keeps the toned-down takeover (k3) exactly as it is; arm `bubble` gets NO pop-up and
  instead, from the visit's 2nd page, a "TCGplayer deals" pill bottom-left (`components/DealsBubble.tsx`, the same file on all four
  sites; rules in `lib/deals-bubble.ts`). A tap opens a bottom sheet of TCGplayer's sealed deals, cases first, then boxes; the ⋮
  menu hides it for the visit or for good. Desktop and each site's existing holdout (Rift 20%, Dex and MTG 10%) are untouched;
  TCG Prices' takeover has no holdout.
- **Rules it keeps.** TCGplayer only (no Amazon, no eBay), labelled Ad, rel sponsored; never on the landing page; never while
  typing, over another dialog or over the phone ad dock; never for Premium (inside `NoPopupsForPremium`); stays dismissed; fixed
  and slid in from off-screen, so no layout shift and nothing in the page's flow; lifts itself above a fixed or floating bottom menu.
  Light or dark is read from the page's own background.
- **Exposure and goals.** Exposed: a phone in the test on its visit's 2nd page, both arms; `deep` on its 3rd. Goal paid; guard buy;
  `deep` and `back` (return within 14 days) answer Bill's retention worry. SEQUENTIAL (daily look from day 3, early call at
  p<0.005 with 100+ hits). Reader: TCGEmpire `experiments.ts` lines `pb1` (Dex + MTG + TCG Prices pooled, event `xp`) and `rc-pb1`
  (Rift, own coin `pb1-arm`, event `rift_pb1`). Bubble events: `bubble` {k: shown|open|close|click|dismiss|empty, v}.
- **Ship rule.** Bubble wins if paid clicks per exposed visitor hold or rise and buy, deep and back do not fall: then the bubble
  replaces the pop-up on phones. Otherwise the pop-up stays and the bubble is removed.

## 2026-12-19: a price-check app for ChatGPT, Claude and other assistants at /mcp (owner)

Bill (19 Dec): "people are going to start getting AI to do their shopping for them … it goes to [our site] and they still have a tracked
link", then tapped "Build it and list it" (a free read-only app in the ChatGPT and Claude directories, under the company account).

- **What.** `/mcp` (`src/app/mcp/route.ts`, `src/lib/mcp.ts`): a stateless MCP server over Streamable HTTP (JSON-RPC POST, no SSE,
  GET 405, no sign-in). Two read-only tools: `search_sealed_products` (query, market, game, limit) and `get_sealed_prices` (slug, URL
  or id, market). Every answer carries the product's page here (`/card/<slug>`) and the time prices were read.
- **Store prices only, no outside links.** Answers name stores and their own prices in the market's currency (`topStoreOffers` /
  `cheapestStoreOffers`, which already drop TCGplayer, eBay and Amazon and other currencies). No store URL, no eBay, TCGplayer market
  or Amazon number (the 17 Dec licensing audit: those are not ours to hand to another product). The buyer reaches the tagged buy links
  only on our page, so an assistant passes on our page, never a bare or tagged store link (the 18 Dec shared-link rule; EPN 3.C).
- **No state.** Nothing is stored per request, no cookies, `no-store` and `noindex`; privacy page says so. It reads the same files as
  the pages, so it costs one function call per question.
- `tests/mcp.test.ts` pins the protocol, the store-only answers and that no marketplace link leaves the server.

## 2026-12-20: ChatGPT app domain check, and a neutral search line

- `/.well-known/openai-apps-challenge` serves OpenAI's plugin-portal token as plain text from `src/lib/openai-apps-challenge.ts`
  (404 while empty). The portal shows the token after the MCP server is connected; paste it there and it rides the next release.
- The game filter also takes a game name ("Lorcana"), and an unknown game is an error listing the ids, not an empty answer.
- The search tool's lead line no longer tells the assistant what to do ("Send the person to …"); it states what the page link
  holds. Both directories reject tool text that steers model behaviour.

## 2026-12-20: The guides get a row of their own on the home page (owner)

Owner, 20 Dec: guides are "our biggest lever to get visitors … I see a lot of sites putting it on the homepage … very easily
accessible". The folded "Guides" line at the foot of the home page (three text cards, behind a click) is replaced by `HomeGuides`
(components/home/HomeGuides.tsx): a store row right after the two product rows (boxes and cases, then best sellers), the four newest
guides this site is the home of (a post with a sister-site canonical is left out), each with a real product photo (content/blog/
photos.ts). A swipe row on phones, four across from lg. Products keep the first rows; plain links; no new data read.

## The store fold test (f1) ended: every store shows (owner, 2026-12-20)

The owner, 20 Dec: a price comparison site must show every store, not only eBay and TCGplayer; people should be able to click
the other store prices without pressing "show more". f1's fold arm (18 Dec) hid every store but the cheapest behind "Compare N
more stores" for half of visitors; its end in `lib/xp.ts` is now 2026-12-20T06:00:00Z, so the boot sets no `data-xp-f1` and the
full list shows. Released at once on the owner's "Deploy anything urgently" ([owner-now]). Never hide store rows behind a click
to raise the paid share again.

## 2026-12-21: "Is this a good price?" for one product: pick it, type a price (owner)

Owner, 21 Dec, approved the top growth ideas; this one is a sealed price checker that needs no link. `/tools/is-this-a-good-price/<slug>`
for every sealed product: the visitor types the price they were quoted and picks their country; the verdict is `priceVerdict`
(lib/link-check.ts, the link checker's own words) against the cheapest in-stock STORE; under it, every row that beats the price, eBay
and TCGplayer first with an Ad tag, then every store cheapest first (lib/good-price.ts `cheaperRows`), then the full price table.
Nothing fetched, nothing stored, no eBay call; the one event is `gp_check` {v, m}, no price. The server HTML carries the answer
sentence and each country's bands (good / fair / typical / pay less), so an answer engine can quote it.
- Indexable and in the sitemap only for the top 200 (lib/good-price-list.ts: sealed products ranked by the home page's demand ranking,
  product page indexable, 2+ stores in stock). Every other sealed product's checker is `noindex, follow`, so a URL that leaves the
  top 200 never 404s; a culled product's checker 301s to the hub. One CDN copy a day (CDN_PAGES).
- The hub page gains a product picker (the 200, shipped with the page) and a plain-link list of all 200.
- The entry line on product pages ("Quoted a different price? Check if it's a good deal") is A/B test gp1 (lib/xp.ts, 22 Dec-5 Jan,
  sequential, goal buy, guard paid): half the visitors see it. If it costs buy clicks the 20 Dec early-cut rule ends it.

## 2026-12-21: Losing A/B arms cut early (owner, 2026-12-20)

Owner, 20 Dec: "if they're significantly underperforming, we need to cut them early ... the one that fucked everything up is not
the answer." Under the cut rule (a variant 20%+ under the control on paid or buy clicks at p < 0.01, TCGEmpire experiments.ts
`harmOf`), two tests end now and everyone gets the control: wt1, the winter look (buy clicks per visitor 48% lower pooled, 64% on
Dex, a second page 37% lower) and tt1, the "or TCGplayer $…" tile line (buy clicks 49% lower, paid 38% lower; Dex and MTG only).
Their `end` in `lib/xp.ts` is 2026-12-21T02:00Z; past it no boot draws an arm.

## 2026-12-18: Address-bar search (OpenSearch)

Bill asked how to get people to check us instead of Google. `/opensearch.xml` (lib/opensearch.ts, one static file) and a
`<link rel="search">` in the root layout let Chrome, Edge and Firefox add the site as a search engine (type the address,
press Tab, search). The template is the page the site's own search box opens, tagged `utm_source=browser-search` so these
searches are counted (Vercel query params). No suggestions endpoint: it would be a function per keystroke.
## 2026-12-18: The extension in Edge and Firefox too

Part of the "first place people check" pass (Bill). The Chrome zip is also the Edge Add-ons upload; `build.mjs --target firefox`
writes an event-page build with a Gecko id and a no-data-collection declaration (`web-ext lint`: 0 errors, 0 warnings).
background.js loads its helpers only where `importScripts` exists. Both accounts are free; Bill signs in and uploads
(extension/sites/tcgprices/stores-edge-firefox.md). `EDGE_EXTENSION_URL` / `FIREFOX_EXTENSION_URL` switch on the /extension buttons.

## 2026-12-18: The extension prices single cards too, and is renamed "TCG Prices: Card & Sealed Price Checker" (1.4.0)

Owner (18 Dec): "the tcgprices extension shouldnt be called sealed price tracker because it should track anything tcg related,
cards included". Renamed everywhere (manifest name and description, store copy in `extension/sites/tcgprices/listing.md`, the
/extension page, privacy). On a TCGplayer page whose id is not a sealed product in extension.json, the extension now finds the
card in TCG Prices Singles' bucket file `/singles/api/open/cards/<id % 512>` (tcgsinglesdb DECISIONS.md 2026-12-18): about 650
priced cards from every game per file, so our server never learns which card a visitor opened (the extension's promise that
nothing about browsing leaves the browser stands). Exact id only; a card is never matched by title on other shops (the matcher
still calls a single card a single card, and the popup now links our card search instead). A card is weighed against
TCGplayer's market price, never the page's lowest listing (any condition); store rows are Near Mint, US only, and link straight
to the store (unpaid, nofollow: `it.d`). Watching a card re-reads its bucket at each check (at most 40 cards a run).

## 2026-12-21 — A leaner home page (owner: "yes pls lets do some cutting ill take all your reccs and just deploy it urgently")

The homepage review found the page stacking a dozen blocks before the game list. Cut, all in `src/app/page.tsx`:
- ONE product row: the most in-demand boxes and cases first (owner, 2026-12-18), then the best sellers it lacks, never a product
  twice (`mergeShopRow`, `lib/home-layout.ts`, 14 products). The separate "Best sellers" row repeated the same boxes.
- "Pick your game" lists the first eight games (site.config order) and one "All N games" link on every width (`HOME_GAMES`); the
  game bar under the header still lists them all.
- A pre-order row with fewer than three products is left out (`PREORDER_ROW_MIN`): the hero pill and the strip already link it.
- Penny is one line inside the hero (`MascotGuide compact`: a small Penny and "Try:" with the examples, no speech bubble), here and
  on Rift and Dex. The flagship sister row (2026-12-17), ad rails, deals, guides row and every price list are unchanged.
- The read: `home_layout` {v: "lean-2026-12-21", k: "seen" | "buy"} (once a visit on the home page, and each buy click in a visit
  that saw it; buy_click is at Vercel's 16-property cap). Compare buys per seen visit, and buy clicks per home visitor 14-20 Dec vs
  22-28 Dec, on 29 Dec. Released urgently on the owner's word.

- 2026-12-21: the leaner home release went out with [owner-now] (the owner said "just deploy it urgently"; the 12-hour code gap had skipped the merge).


## 2026-12-21: Amazon card-care picks switched off (owner: get rid of what performs badly, it "repels people")

The accessory picks (strip above the price table, quick-view row, the older card under the rows) drew about 0 recorded clicks
in the 6-20 Dec non-row ads read, while every pick took space beside the prices. `AMAZON_PICKS_ON = false` in
`lib/amazon-accessories.ts` turns every one off through `showsAccessories`; `accessoryEligible` keeps the old market rule and
the render tests skip while it is off. Set it true to restore. Amazon rows in the price table are unchanged.

## 2026-12-21: the top banner ad is gone, and phones see the products sooner

Owner, 21 Dec: a visitor opened the site on a phone and saw "a search bar and 21 things I could either click or toggle" before any
product, which "made me not want to delve further"; then "The top banner ad … adds nothing … we probably should just get rid of it
completely". The compact top ad strip of 2026-12-10 is switched off for good (`PHONE_TOP_ON = false`, the same switch pattern as the
other ad switches; set it back only with the owner). It is not moved anywhere else: phones keep the price rows' paid links and the
quick views. Where the home hero had extra rows on phones (the season line, Penny's "Try" chips, the market flags, the rating line and
the sister-sites row), they now show from md (768px) up only, so a phone shows the title, the search, one row of ways in and then the
products. The header keeps the market switcher and the search.

## 2026-12-22: Nothing uninvited floats over the page any more (owner: "I want all the intrusive stuff removed")

After the pop-ups (2026-12-20) and the top banner (2026-12-21), a live check of every site still found cards that open on their own
over the page. Off here behind a hard `false`: the sign-in slide in the corner (`SIGNIN_CORNER_ON`) and the deals bubble, db1 ended early (`DB1.end` 2026-12-22T01:00Z); the return and leave nudges were already off. What stays: ads inside the page (price-table rows, in-page rows and
strips), the bottom nav, the product page's buy bar, and alerts or sign-in a visitor asks for. Turn any back on only with the owner.

## 2026-12-22: Visit signals: steps to a buy click, real page speed, searches that find nothing (owner: "collect more data and keep improving")

We counted buy clicks and page views but not where a visit stops, and robots that only load a page hid it. One visit in three now
sends (`lib/visit-signals.ts`, `components/VisitSignals.tsx`, the same files on DexCompare, MTG Compare, TCG Prices, OP Compare and
RiftCompare): `visit_step` {k: "<phone|desk>:<landing page>:<step>", w: 3}, each step once a visit (`act` is the first real tap, key,
scroll or mouse move, so rates are out of people), and `page_speed` {lcp, inp, cls}, bucketed, once a visit for the page it landed on.
Searches that find nothing reach Vercel on every one of the five, through `missWords`, which sends nothing when the words hold an
email address or a long number. No id, no URL, nothing kept past the tab, no visible change. RiftCompare reads them once a day into
the Monday report's "What the data says, what we change" list. Never add a step or page class without keeping every key under 100
(Vercel answers 100 groups a query; `tests/visit-signals.test.ts`).

## 2026-12-21: Measured shipping on the store rows; "Price + shipping" or "Item price"; the low and median on one basis

Reddit feedback (owner's reddit-feedback.md, item 3): a buyer found US$20 shipping on boxes a post listed at item price, enough to
change which deal wins. The table already ranked by delivered total, but only eBay rows carried postage: every store ranked by item
price. The sisters' measured shipping (data/shipping/borrowed.json, 983 stores, used only by Best Basket since 2026-11-25) now reaches
the product page, the quick view and the good-price page (`lib/store-shipping.ts`, `tests/store-shipping.test.ts`):

- A store row gets the figure for ONE item at its own price (`quoteAt`): matched by host and market, in the market's currency,
  measured within 30 days. A free-over-$X threshold counts only when the measured cart at or under this price was quoted free; under
  the store's cheapest measured cart there is no figure. Across addresses it is a range: ranking and "from" totals use the cheapest
  address, the row shows the range. A row with its own postage (eBay) is never re-priced; TCGplayer, eBay and Amazon get nothing.
  Added when the page renders from the bundled file: no fetch, nothing stored. Tiles, alerts, the feed and JSON-LD are unchanged
  (item price).
- "Price + shipping" (default) / "Item price" switch over the rows (`lib/ship-mode.ts`, localStorage `ship-mode1`, event
  `ship_mode`), shown only where a row is measured. The paid rows stay pinned on top in both orders.
- A store with no measurement says "Shipping unknown", ranks after every known total, is left out of the delivered low and median,
  and is never called the cheapest delivered (the pill reads "Lowest price" when the cheapest is not on a delivered basis).
- Over the rows: "Lowest delivered $X · median $Y across N stores · lowest is Z% under the median · M more with shipping unknown"
  (`priceSummary`), on the item basis in "Item price" mode. Under the rows: where the figures were measured to, when, before tax.
- No "good deal" tag from the table alone: the lowest of a long list is nearly always 10%+ under its median, so it would say nothing.

## 2026-12-21: A shared link can name its region (?m=)

Reddit feedback: a link shared with UK prices opened in the reader's own region. `PrefsProvider` now honours `?m=US|UK|CA|AU|EU|SG`
for that visit only (read in the browser, never on the server, so cached pages and canonicals are unchanged) and never overwrites the
visitor's saved choice. Post kits can add `&m=UK` to a UK post's link.

## 2026-12-22: Pages that hold still, lighter pictures, more life

Owner: "surely opus 5.6 can further help improve other areas of the website", then "easier to use and more inviting and more
dynamic", with page visitors as the first goal. An audit of Rift, Dex, MTG, TCG Prices and OP (Playwright in Actions, phone at 4x
CPU slowdown and desktop, axe) set the list. The page body and the pages drawn in the browser keep their height while they load, so
the footer no longer jumps. The share button says "Share" from the first paint (its "get a deal" label test ended: the longer label
pushed the price table down on phones; the deal itself stays for everyone). Discord and Telegram buttons, the vote buttons and small
dots and arrows meet contrast and tap sizes. The search page (the worst jump of the five sites, 0.69 on a phone) holds its place
with a skeleton. "Watch this price" shows to every visitor from the first paint: half of them had seen no button since 18 Nov, in a
test nobody read after 2 Dec.

## 2026-12-22: The live checks always run

The monitor's live checks (home page, `/sealed`, eBay's account-deletion endpoint) were skipped as amber because they waited for a
repository variable, `SITE_URL`, that was never set after launch. On 21 December, 12:04 to 22:07 UTC, Vercel's Bot Protection was on
"challenge" and turned away about 4,000 of eBay's account-deletion notices; eBay disables a key whose endpoint stops answering, and this
site's key also feeds WargameCompare. No alarm fired. The checks now always run against the site's own host and need no variable. The
"Retired card URLs redirect" check is gone: it was YGO Compare's and reads a file this site never had. Bot Protection is back on "log"
and stays there (TCGEmpire DECISIONS.md, same day). `tests/ops-status.test.ts`.

## 2026-12-22: Held back from Google is not held back from everyone

`robots: noindex` speaks to every engine: Bing (Copilot), ChatGPT's own search index, Brave (Claude) and Perplexity drop the page too.
Our gates were written for Google: the stock gate on single cards (2026-12-14, 60,310 released cards down to 1,422 and 2,316 sets down
to 342) and the sister-site gate on sealed products (2026-11-18: two of our hosts must not compete for one product in Google). They now
say noindex to Googlebot by name (`lib/robots-meta.ts` `robotsFor`) and leave the page open to the rest.

- Why it matters: most ChatGPT answers come from its own index and open no page at all, so a page it may not list cannot be named.
  Visitors from ChatGPT here fell 88, 65, 53, 45 a day in the four days after the stock gate shipped, while DexCompare and MTG Compare
  held. Among the 250 pages its crawler read most in a day, 11 reads were of open sealed products and none of a held-back one.
  Evidence, not proof.
- Google sees no change: the strictest rule that names it applies, and the sitemaps are as they were. "everyone" adds no robots key at
  all, because `robots: undefined` drops the layout's large-image tag (the singles pages open to Google had lost it).
- Still hidden from every engine: single cards the import has not released or worth under US$1, page 2 and on of a set, the six games a
  sister site serves in the singles (`index: false`, the owner's call), pack inserts, and sealed products with under two stores.
- IndexNow (Bing and others, never Google) now sends the pages open to them. Read about 5 January: ChatGPT visitors on `/singles` and on
  sister-game products, and Bing's indexed count (541 on 22 Dec). `tests/robots-meta.test.ts`, `tests/singles-index-gate.test.ts`.

## 2026-12-22: An AI assistant that opens a buy link lands on our product page

Owner: "we need ai agents to come to our websites first before going directly to the merchant". In the 24 hours to 02:00 UTC on 22 Dec
ChatGPT's page reader opened 131 of this site's `/go` buy links (721 on DexCompare). Each one handed it the shop's page, and a reader
that ends on the shop's page names and links the shop, not us.

- `lib/ai-reader.ts` names the READERS: they fetch a page to write an answer or build an index (ChatGPT-User, OAI-SearchBot, GPTBot,
  Claude-User, PerplexityBot…). `/go` sends one to the product page the button sits on. A browser an assistant drives for one person
  (Google-Agent, Claude-Agent, ChatGPT's own, which looks like Chrome) is not a reader and goes to the shop exactly as before.
- **The redirect picks by visitor, and the owner chose that** (his card, 22 Dec: "Yes, send AI readers to our page", which said the
  link picks by visitor type, that some call this cloaking, and that it holds even when the assistant's user asked for the store).
  The page itself is the same for everyone, with every store, price and link on it. `/go` is disallowed in robots.txt and noindex, so
  no search result changes. A person's click is unchanged. To undo it, delete the `isAiReader` line in `app/go/route.ts`.
- MTG Compare links straight to its stores and is left as the comparison. Read about 5 January: ChatGPT visitors for each page it
  opened (before: DexCompare 2.9%, MTG Compare 2.9%, TCG Prices 3.7%). `tests/ai-reader.test.ts`.

## 2026-12-22: The clean look: one ink, no glow, a menu you can read (Bill: "very clean websites … less like AI slop")

Bill, 22 Dec: "i want these websites to look less like AI slop and more like state of the art with no bugs", "visitor friendly first",
"apple and google's selling point is that they are clean and easy to understand. We want to be the same". The rules, on DexCompare, MTG
Compare, TCG Prices and RiftCompare:

- The styles are one block at the end of `globals.css` (`clean-look:start … end`). To undo it, delete the block.
- Headlines are one ink; labels are words, not small spaced capitals. No glows, rings, dot grids or colour washes behind a page, and no
  card lifts under the pointer. The brand colour is for what you can press.
- The phone menu is one list of groups; tap one to open it. The second "Sign in" link in it is gone.
- The dark shop banner stays (owner-approved, 28 Nov), flat. The saving badge is dark green words on white. `header {}` no longer puts a
  line under every page's title.
- Nothing changed in the URLs, titles, headings, prices, ranking, ads or structured data, nor in the palette (test th1 runs to 2 Jan).
- The approved slogan "Every price. One look." opens the home page's sentence.

## 2026-12-22: A booster TCGplayer gives a card's rarity is still a booster

"Chromatic Ascension Booster Pack" (710674, DBS Masters, US$5.85) had no page from its release on 27 Nov, while its box and case
did: TCGplayer lists it with the rarity "Common", and `focusCatalog` treats a sealed listing with a rarity as a single card filed
among the sealed. The rarity is now ignored for a listing with no card number whose name ends in Booster Pack, Booster Box or
Booster Display, or their case (`isBoosterName`, `lib/import/tcgcsv.ts`). A real single ("Fire Energy", a prize-pack promo) keeps
its rarity and stays out. `tests/sealed-type.test.ts`.

## 2026-12-22: Crawl audit: pages Google can read whole, and reach

Bill: "I want fully optimised for crawling", and visitors first. From a crawl of the network's sites as phone and desktop Google.

- **Long lists are sent once.** A list drawn by a server component goes out twice: as HTML, then again as React's data. Google reads only the first 2 MB (uncompressed) of a page. /sealed/booster-pack was 2.8 MB and /sealed/booster-box 2.3 MB; they are now 1.75 and 1.46 MB. The rows are now a `"use client"` component fed plain values: the server still writes the same HTML, but the data is only the values. Keep long lists that way; `tests/long-lists.test.ts`.
- **The seasonal pages have a way in.** /boxing-day, /january-sales and /lunar-new-year were in the sitemap with no followed link to them. The Deal Finder links whichever is in season (`salesInSeason`), as one quiet text line.
- **Google can fetch "the cards worth pulling".** The browser asks `/singles/api/open/group/<id>` for it and robots.txt blocked that path, so Google drew product and set pages without the list. That one path is now allowed under `*` (noindex, a day in the CDN); the long-tail bots' rule is unchanged.
- **No link to a type hub that does not exist.** `sealedHref` answers null for a type outside `SEALED_ORDER` ("Bundle" linked /sealed/bundle, a 404).

## 2026-12-22: Search puts what people want first, and the desktop home page no longer scrolls sideways

Live pass, 22 Dec. Two things a visitor meets in the first ten seconds:

- **Search.** Products that matched the words equally were ordered by price, so "booster box" opened with a US$4,051 box from
  2022, then six more four-figure boxes; the newest sets' boxes were not on the list. The tie-break is now how wanted a
  product is (`rankProducts`, lib/home-rank.ts: views, buy clicks, stores in stock, how new), built once per instance. The
  words still decide first; cases still rank under the box unless asked for. The game's name is part of a product's search
  words too ("one piece booster box", "yugioh tin", "mtg bundle" found little or nothing before).
- **Home, desktop.** The page scrolled 199px sideways into empty space. The cause was `.hero::after`, a rotated ring pattern
  hanging 19% past the hero's right edge, on a panel whose overflow is visible. The home panel no longer draws it; any other
  hero clips it (`overflow-x: clip`).

## 2026-12-22: Primepull TCG removed and blocked

Owner, on the decision card: "Remove and block it". It takes only Zelle, Chime, Revolut, Apple Pay, Wise, bank transfer or crypto, with payment instructions sent after the order; it names no address or
owner; it has a US$350 minimum order our rows never showed; and it sat at a median 70% of the other US stores on the 59 products we
could compare. No buyer complaint was found, so no page calls it a scam: it is simply absent.

It is in `data/store-blocklist.json` (the import, the vetting and the probe all read it) and out of `data/crawl/own-stores.json`.
DexCompare drops it the same day, so no sister feeds its prices here. Its rows leave with the next import.
- `/stores/primepulltcg` redirects to `/stores` (`RETIRED_STORES`, `lib/store-pages.ts`): a page we published never 404s.

## 2026-12-22: The first line under a heading is the answer

Owner: "we need to focus" on AEO. Free ChatGPT answers mostly from its own index, which keeps a page's address, its title and about 200
characters from the heading on, and opens no page in nine of ten of those answers (Peec and RESONEO studies, 2026). Our set, pre-order
and game pages spent those characters on "Every TCG store we track with a … listing, cheapest first". They now open with today's answer:
"Cheapest Pokémon Flowing Fists pre-orders in the US, checked by TCG Prices on 21 December 2026: Booster Box US$149.97 at Larry's Game
Store, …. Out 6 February 2027."

- Where: `/preorders` and its releases, `/sets/<set>`, `/games/<game>` and its types, `/card/<product>` (the same sentence as before, moved
  to straight after the name, from 640px up as before) and the singles' game, set and card pages. Titles, headings and links are unchanged
  (the core update freeze to 25 Dec).
- `lib/answer-lines.ts` writes them from what the page already shows. Never a TCGplayer, eBay or Amazon price as a store's, never a stale or
  converted one, never a pre-order as in stock; no store with it says so and gives TCGplayer's market price, named as that. Our name stands
  in the line because those pages' titles do not carry it, and an answer can only credit a name it was given.
- The HTML carries the US line; a visitor elsewhere sees their own market's (`components/AnswerLine.tsx`). The longest of the six versions
  holds the height and a changed line is a new element: without that the pre-order page jumped 0.17 on a UK phone (0.002 now).
- The pre-order page's "booster box on TCGplayer" read the first box filed in the set, the US$420 Collector Booster on Nauctis; it is
  the plain booster box now (US$122).
- Read about 5 January against MTG Compare and DexCompare, which got the same lines today: ChatGPT visitors for each page it opened (3.7%
  here before). `tests/answer-lines.test.ts`.

## 2026-12-22: A shop that posts nothing is not the cheapest shop

Larry's Game Store was the cheapest shop here on 150 products and named in the first line of the Flowing Fists pre-order page. Its banner
says "We are currently doing in-store pickup only. We are not shipping any orders." Gamer's Gauntlet (55), Cosmic Games (29), Columbus Card
Shop (25) and Game Realm (8) are the same: a feed and a cart that look normal, and no way for a visitor to buy. DexCompare and MTG Compare
found them the same day (their DECISIONS.md) by opening a page of every shop they read.

- Both now publish the shops whose own words say no online orders, or in-store pickup only: `data/public/closed-shops.json`, shop key and
  when it last said so. `closedShopHosts` reads the two lists by host and `sellOutClosedShops` writes every row of those shops as sold out,
  whichever sister or crawl it came from (`lib/import/sisters.ts`, called by `scripts/import-all.ts` before the vetting). No shop is
  visited from here for it. An entry over 72 hours old is forgotten, and a missing file closes nobody.
- Their Magic and Pokémon rows arrive sold out from the sisters anyway; the list is for the other games: 108 of the 285 products and
  markets these shops led. `tests/closed-shops.test.ts`.

## 2026-12-22: The Hot 100 opens on its chart

Bill: "we need to 1. understand why our sites wer eperforming well before / 2. Implement changes to help us reach a higher peak". The
best week the sites had came from ranked lists opened on a phone, so every such list was opened on one. DexCompare, MTG Compare and OP
Compare's charts changed the same day.

- Here a phone met three product cards, the email box, then names cut at two lines with no picture and no price that moved. The chart
  now starts under the heading (first row 221 px down): photo, whole name and game, TCGplayer's market price, the rise, and Buy with the
  cheapest copy in stock in the visitor's market. "Shop the top risers" stays from 640px up. The email box stands after the tenth row
  (`HOT_FIRST`); the share button and how it works stand under the lists. The drops are drawn the same way.
- The dear row is real. "FINAL FANTASY - Collector Booster Display Master Case" shows US$48,000 because that is TCGplayer's market
  price, and Buy US$50,000 is its lowest listing there.
- Title, heading, description and address are unchanged. `tests/hot100.test.ts`.

## 2026-12-22: Bing hears about a page when it is live, and again when it says something new

- Owner, 22 December: AI answers matter ("we need to focus"), then "what about yahoo and bing". Copilot, Yahoo and most of DuckDuckGo
  answer from Bing's index, and IndexNow is how a site tells Bing that a page changed. Google does not take it.
- What was wrong. The ping ran minutes after the data commit, before Vercel had built it: a new product's page was still a 404 and a
  changed one still its old self. The 49 pre-order pages, `/sealed/<type>` and most other lists were never on its list. A set, game or
  type page was sent once and never again, though its prices change every day; and today's new first line on every page would have gone
  unsaid.
- Now (`scripts/indexnow-submit.ts`) the list is the sitemap itself plus the set and product pages open to these engines but held back
  from Google: 4,540 pages. Set, pre-order, game and type pages go again when their first line names another price or shop or is worded
  anew (its day left out), guides when edited, the home page and the lists of the day's prices once a day, products when their cheapest
  US store price moves 5% as before, and every product once when the sentence they all carry is worded anew. Still never everything on
  each refresh, still at most 1,000 a run: this first round takes five runs, a day and a bit.
- `scripts/wait-release.sh` holds the ping until Vercel says this run's own commit is live (at most 25 minutes). Not live: nothing is
  sent, nothing is recorded, and the pages stay due. The ops check "Bing ping" is amber after three days without an accepted ping.
- Read around 5 January in Bing Webmaster: indexed pages (541 on 22 December) and Copilot citations (66 in the week to 20 December).

## 2026-12-22: Released the same day, on the owner's yes

The owner asked for one urgent release of everything merged on 22 December ("When all pending tasks are done do an urgent deploys of all
these changes"), rather than waiting for the next scheduled build. This entry is that release; no code changes with it.

## 2026-12-22: Every page fits its window

After the day's release every kind of live page was opened at 13 widths, from a 320px phone to a 1440px computer: 53 pages of 35 kinds
here. Three were wider than the window, so the page slid sideways: the two sale pages by 15px at 320px, and `/data` by 10 to 50px on
phones up to 360px.

- The sale list was a bare `grid`, whose one column is as wide as its widest row (the email box inside it). It says `grid-cols-1` now,
  and a row's word column `minmax(0,1fr)`: both shrink.
- `/data`'s credit line is one long piece of code; it breaks now.
- `tests/fits-the-window.test.ts`. No words, links or addresses changed.

## 2026-12-22: The quick view's first screen shows a whole shop button

Measured on the live site on 22 Dec (iPhone SE 375x553, iPhone 390x664, tablet, laptop 1366x657) after the "View deal at" button left the quick views: on a phone the first screen of the panel had no whole shop button. Here the name, Share, a 120px band for the photo and the table's summary filled it. Now on a phone the photo is a 64px thumbnail beside the name and the full-page button at the foot is slimmer; from sm nothing changed. No button and no ad was added. Measured on a local run of TCG Prices: 2 whole buttons at 320 and 375px, 4 at 390px, 7 on a tablet, 3 on a laptop.

## 2026-12-22 — The home page opens with prices

We counted which pages ChatGPT opens for its users (Vercel's own request counts, 24 hours to 07:00 UTC, 988 on this site). `/` was the
page it opened most, 55 times, and the first-line change of the same day had not reached it: it said how many stores we read, and an
assistant's index keeps about 200 characters from the heading on. The same is true of `/sealed` and the sale pages, four days before
Boxing Day.

- **`/` and `/sealed`** (`lib/home-line.ts`, `wantedAnswer`): "Cheapest in US stores, checked by TCG Prices on 22 December 2026: MTG Star
  Trek Play Booster Display US$104.95, Pokémon Delta Reign Booster Box US$149.99, One Piece The Dominance of God (OP18) Booster Box
  US$149.99." Three games, in the order the hero links them, each with the box people open most that a store in the visitor's market
  has in stock (the plain box of its three most opened, not the Collector one). Never "the cheapest box": that is often a listing filed
  as the wrong product. The owner's "Every price. One look." stays first and "Every store we track is listed, paid or not" stays last.
- **The sale pages** (`saleAnswer`) name one deal in each of the page's first three countries, for Boxing Day Australia, the UK and
  Canada: the deal people want most, against the middle of five or more stores. Never the widest gap, the likeliest wrong listing. The
  page then says when the sale is; what the day is and how the page is made moved to "How to read this" at its end.
- A site of one game (SWUCompare, FabCompare) names its one box and the store.
- Corrected the same day: the box's price is its cheapest row in stock today. It was the shelf's cheapest row, which counts pre-orders
  (sold-out ones too), so one shop still taking pre-orders dropped a box from the line. And a product whose name already says its set is
  named once ("Armory Deck: Boltyn").
- `/` is a static page: the HTML carries the US line and the browser swaps in the visitor's market, with the longest line's height held.
- Titles, headings, descriptions and links are unchanged (the core-update freeze ends 25 Dec). `tests/answer-lines.test.ts`. Read about
  5 January: `ai-reads.json` (TCGEmpire, branch `ai-reads`) counts the opens a day.

## 2026-12-22: A sister's photo is checked against TCGplayer's own row

DexCompare's and MTG Compare's products reach this site by the TCGplayer id in their photo. DexCompare is joining its split pages into
one page a product (CompareEmpire #725), and four photos would then stand on two of its pages each: an id two products share prices
neither, so those shops would have gone from this site.

- A photo can also be wrong. DexCompare's page of ONE 30th Celebration mini tin still has the photo of the Sam's Club four-pack, so that
  four-pack stood here at US$29.99, one tin's price, against TCGplayer's US$57.
- Now (`tcgIdsOfProducts`, `lib/import/sisters.ts`) TCGplayer's own price row on the sister's page settles it, still an id and never a
  title. The photo's id is not the product's when the row of that id stands on another product. A product on a shop's photo is read by
  its own row. An id two products still claim prices neither. A product whose photo and row name two versions of the same box (Chilling
  Reign's two Elite Trainer Boxes) keeps the photo's, as before.
- Measured on both sites' data of the day and on a rehearsal of DexCompare's joined pages: no product here changes to another id. 17 of
  DexCompare's products and 12 of MTG Compare's are read that were not, each read by hand: the Flowing Fists, Nauctis and Darkhold
  Destiny cases, the Mega Charizard X and Y tins, the Ascended Heroes and Zarude two-pack blisters.
- The Booster Box Index (`scripts/box-index-edition.ts`) reads New Zealand by the same rule. `tests/sister-tcg-ids.test.ts`.

## 2026-12-22 — The Hot 100's link picture shows the products, and guide photos that exist

A Reddit link post shows its title and one picture. MTG Compare's Hot 100 brought 4,717 phones from one post in November, so the picture is
part of the post. We opened the link picture of 53 pages here.

- **`/hot-100` drew names in small type that ran over themselves.** It is now three rises beside three drops, each with TCGplayer's photo,
  its change and its price, in the shop's own light look (`lib/og/list-card.tsx`; Archivo and IBM Plex Mono as static woff files, because
  the drawer reads neither woff2 nor variable fonts). The rows are the page's own (`hotChart`, `hotDrops`), it is drawn once a day, and a
  photo that fails leaves its place empty. `/movers`, the Deal Finder and product pages stay text only: one picture a page would be tens of
  thousands of PNGs (the cost rule of 8 November).
- **12 guides pointed at products TCGplayer has no picture of** (new boxes and pre-orders: Ignition of X, Umamusume, Gurren Lagann, the
  Flowing Fists case), so `/blog`, the home page's guides and eight link previews showed a broken picture. The catalogue already knows
  (`image: null`). A guide whose box has no picture yet shows its set's own cards: Ignition of X its chase cards, the star-rarity guide the SR
  and the SR*** of the one Rem it writes about, the card-number guide the three games' cards.
- **Both Flesh and Blood guides showed a Dragon Ball box**, and now show Flesh and Blood's.
- `tests/blog-photos.test.ts` fails on a product without a picture and on another game's product; `tests/hot100.test.ts` pins the picture.

## 2026-12-22: A title that ends in a language code is that language's print

After Lorcana Compare's check of the day (94 prices on English pages were French, German, Italian, Japanese or Chinese boxes) we looked for
the same here, over every in-stock store row whose web address names a language, and read the shops' own pages.

- The sisters' rows are clean at the top: apart from Lorcana Compare's, which go with its next run, none was the lowest price in a country.
  **Our own crawl's were not:** a German "Icons 2027 Edition: Starter Box - DE" at EUR 24.99, a French "Riftbound Origins - display 24 boosters - FR JCC"
  at EUR 125 (the English box is EUR 149.90), "Armory Deck: Boltyn - ITA" at EUR 29.90, "... Kayo - FR" and "... Twin Suns Deck DE" were each
  the lowest price in Europe on the English product's page, so also on Flesh and Blood's and Star Wars: Unlimited's own sites.
- `isForeign` knew the languages' names and a code in brackets, never a code that simply ends the title. It does now (`FOREIGN_END`): a
  code in capitals, after a dash or bare, with or without "JCC" (French for TCG). A title that says English as well is left alone, and so is
  a bare "IT" ("CAN YOU MAKE IT").
- Only refuses. On 158,644 shop titles of DexCompare, MTG Compare and Rift Compare it refuses three more, all Spanish prints, and none of
  the 5,051 catalogue names. Not a web-address rule: Gamers Academy sells the English "Against the Odds" deck at an address ending "-de-kopie".
  `tests/match.test.ts`, `tests/crawl.test.ts`.

## 2026-12-22: A shop that says "Langue : Française" on the product's page sells the French print

The rule above reads titles. OP Compare's cheapest "OP-13" box in Europe turned out to be a French one whose title is plain and whose page
says "Langue : Française", so we read what the 1,042 shops of our own crawl say about language anywhere in a listing (a read-only run over
253,867 listings, 22 December).

- **Three places are right every time**, and the crawl now refuses a listing by any of them (`foreignPrint`, `lib/import/crawl.ts`): a label in
  the page's text ("Langue : Française", "Sprache: Deutsch"; `foreignByLabel`), the only option a listing has ("Japonés"), and a French or
  German article number ("2026-BT30-FR"). A title in the other bracketed codes, "(ITA)", counts as a title does. `products.json` already
  carries the page's text, so no shop is asked for anything more.
- **Tags are not read.** They were wrong about as often as right: "Japanese" on Weiss Schwarz boxes titled "English", "Castellano" on a Star
  Wars pack titled "(Inglés)", "Giapponese" on One Piece boxes titled "(EN)". A shop files a whole game under its tag.
- A title that says English outranks all three: one shop's English "Omens of the Third Age" display carries the French article number it was
  copied from. "-ES" is not read as Spanish: "DBS-BE14-ES" is an Expansion Set. "(Non-English)" no longer
  counts as English.
- It refuses 437 listings of the run, most of them single cards we never list. 14 were rows here, and eight of those the lowest price we
  showed in Europe: four Dragon Ball Super Masters packs, Flesh and Blood's Dusk Till Dawn and Bright Lights boxes, and two Weiss Schwarz
  boxes. `tests/crawl.test.ts`.

## 2026-12-22: Closed shops, from one daily list of every shop

Since this morning a shop on DexCompare's or MTG Compare's list of closed shops is sold out here. Those two sites open a product page and know
four or five wordings, and they do not read every shop we do.

- **RiftCompare now asks every card and wargame shop once a day,** on its home page and shipping policy (1,658 today, 34 closed), and publishes one
  list on the `closed-shops` branch of TCGEmpire. `dailyClosedHosts` (`lib/import/sisters.ts`) reads it beside the two it had. Same terms: only the
  shop's own words, 72 hours, and a list that cannot be read closes nobody.
- **What it changes here:** 564 in-stock rows, the lowest price on 64 products and the only one on 16. Game Grid Lehi ("We are only able to ship TCG
  singles at this time") led 37 of them and Dragon Egg Games ("We do not offer shipping") 12: The Lost Caverns of Ixalan's Gift Bundle is $410, not
  $250.
- A shop may post some things only, so an entry can name them. We sell sealed product: a shop that posts only single cards is closed here.
- **One box at a shop that does post:** our own crawl now refuses a title that says "In-Store Only" or "Pick-Up and Purchase Only", as DexCompare and MTG
  Compare do. The title only: nine products here were led by a listing whose web address says "in-store-only", and the three we opened say nothing of
  the kind in title or text. The shop had kept the address of its pre-order.
- `tests/closed-shops.test.ts`, `tests/crawl.test.ts`. Undo: the `dailyClosedHosts` call in `scripts/import-all.ts`.

## 2026-12-22: The booster box guide opens with the games people ask about

"How much is a booster box" had 203 Google impressions in 28 days at position 11 and no click. The guide's answer named the two ends of
the table, so today it told a Pokémon buyer about hololive and Fusion World.

- `{{boxanswer:pkm,mtg,op,ygo,lor,rb}}` (`boxAnswer`, `lib/game-study.ts`) is one sentence: the newest box's price in each of those games,
  linked, with the check day. The guide names the games; the engine never does. It is also the first FAQ answer.
- A game is left out when no US store has a box in stock, or when no second US store is within a fifth of the price.
- Title, description, heading and URL are unchanged until the core-update freeze ends (25 Dec). `tests/booster-box-cost.test.ts`.

## Blank product photos show the site's mark (Bill, 2026-12-22)

The live audit found dead store photos leaving empty tiles. `ImageFallback` (one listener in the layout) retries a failed photo once,
then shows the site's mark at 35% on the same plate. It also catches a photo that failed before the script ran. Nothing moves, and
no store photo is copied or replaced in our data. `tests/image-fallback.test.ts`.

## 2026-12-22: "Cheapest" in the first line means in stores, and TCGplayer's lower price stands beside it

The first line of a product page said "Cheapest in-stock price for X in the US … at Shop B" from store rows only, while the table under it
calls TCGplayer's row the best price when it asks less. That was 2,262 of the 3,476 products a US store has.

- **"in US stores", never "in the US",** on product, set, game, type and pre-order pages. When TCGplayer's own row is lower the product line
  gives it too: "US$29.99 at Shop B (US$20.92 on TCGplayer)". eBay's row stays out of it: it is an ad row, and never "the cheapest".
- **No US store:** the line gave no US price at all on 1,525 products. TCGplayer's price now answers ("X on TCGplayer, checked by TCG Prices on
  …: US$479.21"), then says that no US store has it, then a store abroad as before. 25 products are left without a price.
- **The price inside 200 characters.** An assistant's index keeps about that much from the heading on. The heading and the line both say the
  product's name, so a name over about 50 characters pushed the price out of it on 1,180 of 5,051 products. Then the line leaves the name to
  the heading right above it. 42 are left, with names over 110 characters.
- Text under the heading only: titles, headings and descriptions are unchanged (title freeze to 25 Dec). `tests/answer-lines.test.ts`.

## 2026-12-22: A set page's first line leaves a long set name to the heading

The same fault as on product pages, one level up: the heading says the set's name and the line under it said it again, so with a long name the
first price stood past the 200 characters or so that an assistant's index keeps from the heading on. That was 658 of 1,265 set pages and 7 of 49 pre-order pages.

- `setAnswer` is told the heading it stands under (`SetInput.heading`). When both names and the first price do not fit, the line says "Cheapest
  prices in US stores, checked by TCG Prices on …" and leaves the name to the heading. 28 set pages are left, each with one very long product name.
- **No store in the market has any of it:** the line opened with "TCG Prices found no US store with …" and gave TCGplayer's price last. The price
  comes first now: "TCGplayer's market price for … on …: Booster Box US$99.99. No US store TCG Prices checks has any of it in stock."
- Text under the heading only: titles, headings and descriptions are unchanged (title freeze to 25 Dec). `tests/answer-lines.test.ts`.

## 2026-12-22: A shop whose pre-orders have closed is not taking pre-orders

"Is it worth it?" on a product page counts the stores that take pre-orders. It counted every row with the pre-order mark, sold out or not. On 25 of the 96 products that only have pre-orders the count was too high: Into the Inkdark's booster box said 42 stores, and 28 take them.

- `openness` (`lib/buyer-read.ts`): a store has it, takes pre-orders today, or is sold out, and a closed pre-order is sold out. A shop with an open and a closed row counts as open.
- The price table already counted this way, so the two agree now. `tests/buyer-read.test.ts`.

## 2026-12-23: The home page's link picture shows real boxes

Reddit, Discord, X and WhatsApp show this picture with a link to the home page and with every page that has no picture of its own. It was text only. It is now six booster boxes, one per big game, on a white shelf (owner, 2026-12-18: a real product photo, never a text cover).

- One fixed file, not drawn on request (owner, 2026-10-14). `docs/share-image/` draws it, for this site and for Gundam Compare (its Gunpla pages too), Lorcana Compare, YGO Compare, Cyberpunk Compare, FabCompare, SWUCompare, FigureCompare and BrickCompare. Its README says how to draw it again when these boxes are no longer the newest.
- No price on it. The one count is rounded well down: 1,023 stores have a row today and it says "over 1,000".
- Reddit keeps the picture a link had when it was posted, so old posts do not change.
- `tests/home-picture.test.ts`: both files are the same picture, at the declared size, under the 600 KB WhatsApp shows.

## 2026-12-23: An eBay title is read whole before its price opens a price table

The eBay row is the first row of every price table, and its search asks for the cheapest listing first. `listingMatches` only counted the words of the product's name in the title: four in five were enough, and a word too many was never looked at. All 1,153 rows shown on 22 December were read by eye, and 182 were not the product at a true price:

- 92 were another product: "Pitch Black Booster Bundle" at US$38 on the Mega Evolution bundle's page, which 20 shops have from US$57.99.
- 83 were a part of it, several of it, opened, damaged or graded: "Box Only, No Packs", "Missing Foils", "READ".
- 7 had a price no shop's market allows: a Phantasmal Flames booster box at US$220 beside 19 shops from US$345.

The same count turned right listings away, because sellers shorten names. Of 7,382 titles DexCompare and MTG Compare had read for the same TCGplayer products it refused about 1,300 right ones ("ETB", "Foil" for "Traditional Foil Edition"), and 293 of the 419 titles OP Compare had read, nearly all because "OP-09" looked like a single card's number. No Japanese Pokémon box could be named "Japanese".

What decides now:

- **The title, read whole** (`lib/import/ebay-title.ts`, in place of the count). It must not say a part, opened, damaged, several, "read", or another finish. A year, a volume or a series number must be the product's. It must not name another product of the game better than this one, nor another set, nor leave out what tells this one from the rest. This is read from the catalogue, so a new set needs no new rule; how a game's sellers write is `GameLine.titles` in `site.config.ts`.
- **A set's code says the set's name** ("SV8a", "OP-09", "[ST29]"), and "Japanese" is no foreign word on a line that is Japanese.
- **eBay's own condition:** a listing filed as used, opened, graded or ungraded is passed over.
- **The price** (`EBAY_BAND`, `lib/import/sanity.ts`), where five or more shops have it in stock: at least three quarters of the lower of the cheapest shop and TCGplayer's market, and at most 1.75 times the shops' median or 1.5 times TCGplayer's market, whichever is more, plus US$8 of postage. With fewer shops nothing changes.
- A search reads 50 results instead of 25, so a right one is still there below the refused ones. The number of calls is the same.
- "Extra Booster: … Box" is typed a booster box; it was a pack.

Measured without a call: 438 of the 2,875 saved rows go at the next import (their pages show the tagged search and our labelled estimate until the next search). Products with at least one passing title among the sisters' go from 815 to 1,018 of 1,067 for Magic, 562 to 575 of 587 for Pokémon, 77 to 82 of 82 for Japanese Pokémon and 61 to 86 of 91 for One Piece. Of 784,004 pairs of product names, 8 pass as another product's title (15,048 before), each the same box that TCGplayer lists twice.

- **Refused on purpose:** a title that states no finish on the page of a Non-Foil Secret Lair whose foil is dearer or cheaper, "Unplayed", "Deck Only", "READ", a blister or tin whose design is not named.
- After changing a rule: `npx tsx scripts/ebay-title-audit.ts --pairs`, and read it by eye. The tests held green all along while one row in six was wrong.
- `tests/ebay-title.test.ts`, `tests/ebay-title-sellers.test.ts` (104 real titles), `tests/sanity.test.ts`. FabCompare copies these rows, so it gets the same ones.

## 2026-12-22: The price charts forget the prices that were never this product's

The chart's "Low" still remembered what this week's fixes took out: US$94.99, a Japanese box, as the low of a US$150 One Piece OP-18 box; US$100, a shop's "Loyalty Box", for OP-16's; a US$10 single card for a US$40 Gundam starter
deck. With the right price back it read as a rise that never happened.

- **Every day since 15 November was worked out again from that day's own saved prices** (`data/public/prices` in git), without the listings that the sister sites' rules of 22 December refuse, without other languages and without the shops
  that post nothing. 2,800 product-days in 169 charts, each one read. 1,617 of those days were another language, the rest single cards, event packs, packs opened on a stream, one pack or one deck of a display. A day changed only where the
  record still said the wrong price; the days already corrected for closed shops and joined pages were left alone.
- **An address alone is a poor witness.** A German or French shop often makes its English listing by copying the other one, so "…-display-de" can hold a title that says "EN". A listing that is still here today passed today's rules with its
  title and was kept; for the older ones the titles DexCompare, MTG Compare and Rift Compare had stored since 18 November were read too. 87 past listings had nothing but their address ("japanisch", "-ita", "-fr"), each one read.
- Cartes Pokémon and LorenZone sell the Japanese and the French One Piece cards under plain titles (OP Compare's `defaultPrint`): there only an address that says English counted.
- **Nothing is filled in.** Every new price is one a shop showed that day; where no other shop had the product in stock the line has a gap. 32 charts had held only such prices and show TCGplayer's line alone.
- `data/` belongs to the import and is never edited by hand. This was a script, run once, merged while no import was going; the next import carries on from the corrected record. Until the sister sites' own next price runs have carried
  their fixes here, about 50 of these prices can come back for a day: the same script takes those days out afterwards. SWU Compare and FabCompare copy these files with their daily sync. To take it back, revert the pull request.

## 2026-12-23: eBay is asked for English boxes where the Japanese one has the same name

The first eBay row of 115 products of 12 games was read the evening after the title rules went in, by its title and, where its seller had not filed it as English, by its photo: 111 were right. Two were another language that the title never said (a Chinese One Piece "Carrying on his Will" pack, a Japanese Gundam "Clan Unity" deck), one was another deck and one another kind of pack.

- **eBay's own language field** is now part of the search for One Piece, Gundam, Fusion World, Digimon and Union Arena (`GameLine.ebayEnglish`): Bandai sells the same boxes in Japanese and Chinese under the same names and codes. Asking the same products both ways gave 74 of these games' rows as English against 75 without the field: only one product is left without a row.
- **Not for the other games.** Of the 13 first rows whose seller had not filed them as English, 11 showed no other language in their photo, and Weiss Schwarz and Vanguard would lose a row on 3 of 14 products.
- "Yugioh" is the game's name, not the Yugi of "Yugi Reloaded": a Kaiba Reloaded deck stood on that page.
- A booster pack's page refuses the set's other packs (power up, hanger, event, promo, winner, topper) unless its own name says the word. "Structure Decks x 3" and "Promo Pack x 2" are several.
- Three more of the 2,873 saved rows go; no other row changes, and no product's name passes as another's that did not before (`scripts/ebay-title-audit.ts --pairs`). The number of calls is the same.
- `tests/ebay-title.test.ts`, `tests/ebay-local.test.ts`. OP Compare asks eBay the same way since the same day, for single cards too, where it mattered far more (44 of 111 cheap first rows were a Japanese or Chinese copy, or a proxy).

## 2026-12-23: The list pages open with their answer

We opened the 25 list and landing pages an assistant's index reads most here: 10 gave a price and a day in their first 200 characters. The
others said how the page works. Nine kinds of page now start with their own answer, right under the heading (`lib/home-line.ts` picks the
products from the day's data, `lib/answer-lines.ts` has the words), and the sentence that stood there got shorter, so no page grew:

- **`/sealed/<type>` and `/compare-trading-card-game-prices`**: the cheapest in-stock price of what people open most in three games.
- **`/movers`**, **`/hot-100`**: the first riser and the first faller of the lists below; the chart's number one. The Hot 100's line takes
  the two lines of the sentence it replaces, because the chart has to start on a phone's first screen.
- **`/tools/deal-finder`**: the US store deal people want most. **`/black-friday`, `/cyber-monday`**: the deal people want most in the US,
  the UK and Canada, as the other sale pages have since the 22nd. `saleDealRows` keeps those three in the list whatever their percentage.
- **`/restocks`**: two products back in stock in the last two days that the same store still has at the same price, at most a fifth above
  the market's cheapest store (`nearLowest`). 256 of that day's 662 restocks were dearer than that: the list has them, the line does not.
- **`/singles`**: the most valuable card of the first three games whose dearest cards we list, each game named.
- **On a phone each restock has its product's name on a line of its own**, the shop and the price under it. One long shop name had cut
  every name to four letters ("Spar…").

Reading every line against the product's own page changed three rules, for the lines of the 22nd as well:

- **A deal is not one where TCGplayer asks less.** The "top US deal" was a Glorious Victors box at US$40.99, 39% under the middle of the
  stores, with TCGplayer's own row at US$31.32 in the same table (`worthNaming`).
- **A price no second store comes near is not named** (`lowest`: the next store asks at most a fifth more), and a product only one store has
  gives way to one a second store backs. The home page's line is the same as before in all six markets.
- **A name that does not open with its set stands alone behind its game** (`named`): "Pokémon Unova Heavy Hitters Premium Collection", not
  "Pokémon SV: Black Bolt Unova Heavy Hitters ...". Read over all 5,061 products.

`tests/answer-lines.test.ts`. To undo one page, take its `AnswerLine` or `AnswerParts` off.

## 2026-12-23: What four more catalogues taught the eBay title rules

Gundam, Lorcana, YGO and Cyberpunk Compare took this site's title rules (`lib/import/ebay-title.ts`) on 22 December. Run over those sites' 2,617 saved eBay titles, and read by eye, they met ways of writing that this site's own rows had not shown yet, so they come back here with what was learned:

- **Packs taken out of the box:** "Box With 34 Packs", "With 19 Sealed Packs". `NO_FULL_BOX` lists counts that are no full booster box in the games here.
- **The pack out of a tin** ("2022 Tin of the Pharaoh's Gods 1st Ed English Pack", US$8.99), and a deck's cards in their own wrap without the box ("Artwork and Brick").
- **Loose packs that add up to a box** ("24X … Sleeved Packs same as Booster box"), a Brazilian box, a line of see-through picture cards ("Clear Card Vol.2 Booster Box").
- **Another set's code** is read on every page: "G-TB01 Touken Ranbu" is not DZ-TB02. A title that also carries the product's own code is still right.
- **A second kind under one name** (`GameLine.titles.kinds`): a tin beside its Mega Pack, a Gundam deck beside the Gundam Assemble set with the same number.
- **Condition words are compared as whole words.** "MP" was let through on a product named "Dual Impact".

Not taken from those sites: "a title must name the game". Here it refused about 18 right listings for one wrong one.

Six more of the 2,873 saved rows go, all six wrong; no row that was refused before comes back. Of 783,686 pairs of product names 6 pass as another product's (8 before), and no product's own name is refused (`scripts/ebay-title-audit.ts --pairs`). The number of calls is the same. `tests/ebay-title-sellers.test.ts` holds the new titles, the wrong ones and three right ones that must stay.

## 2026-12-23: The empty shortlist says what works

The header's shortlist icon opens a drawer that is empty for nearly everyone. It told them to "Tap Save beside any store's price", and
the rows have had no such button since 12 December (`CART_ADD_ON`, the owner's cut). The drawer and `/cart` now lead to Best Basket, which
has its own product search, then to today's deals. Prices saved before 12 December still show and still check out. DexCompare and MTG
Compare changed the same way on the same day. `tests/shortlist-empty.test.ts` fails if the save button comes back without its words.

## 2026-12-23: One card out of a deck is not the deck

Shops file a single under its set's words, and the import read those words: the card "Dan Yuki" (US$0.40) was the cheapest shop price of the Digimon Time Stranger Promo Pack, "Concoct Agony" (CA$4.50) that of the FaB Mastery Pack Assassin. A card's code in the title gives some away (`namesCardCode`); most titles carry none, and rows from the sister sites that share the card engine carry no title at all.

- **Read against TCGplayer's own card names** (`lib/import/single-card.ts`). The import already downloads every card of every set it reads and threw the names away; it now keeps them as a list of words. A title, or the link of a row without one, that OPENS with a card's name and then says what the card came out of is that card.
- **What a card's name alone does not prove.** Decks and tins are named after cards, and cards after sets. The name must share no word with the product or its set, be no set's name and not open with the game's own name; a title that holds a deck's whole name stays the deck ("Isperia, Supreme Judge - First Flight - Starter Commander Deck"); a box, a case or a bundle is never judged; nor is a link the shop copied from an older listing ("...-copy").
- **Asked everywhere a row can come in by words:** a sister's row without a title, and our own crawl's pick by id (unless TCGplayer's photo proves the id), by title and by the AI pass. The words "single card" in a link are enough by themselves (`wrong-product.ts`).
- **Read by eye before it went in.** Over 79,793 shop links 28 are refused, over 6,961 titles the AI pass placed 1, over the 1,591 titles that open with a card's name and that the matcher would place 106: every one is a single card. In the last export 42 rows on 23 products go, 12 of them the cheapest in stock on their page.
- **33 product pages were a single card themselves:** Sorcery's Gothic avatars (16), Palworld's prototype cards (15) and two Digimon promos. TCGplayer gives them no card number, so they passed as sealed, but it files a card's type with them (`singleCardIds`, `lib/import/focus.ts`). Their addresses go to their set or their game.
- **A set without products no longer answers 404.** A set leaves the catalogue with its last product, and its address then led nowhere: 30 sets on 23 December. `culled.json` already knew each one's game, so the address goes to the game's hub (`culledSetRedirect`).

Known and left: a link that puts the set in front of the card ("gundam-promotional-cards-elan-ceres-…-store-tournament-participation-pack-05-common", CA$0.25) is not caught, and a re-used link is not judged. `tests/single-card.test.ts`, `tests/crawl.test.ts`, `tests/sister-snapshot.test.ts`, `tests/continuity.test.ts`.

## 2026-12-23: No deal where TCGplayer asks less

27 of the 95 US rows on the Black Friday page, and 205 of the 1,014 US prices the Deal Finder weighs, were "deals" on a box that TCGplayer itself sells for over 5% less (The Hobbit bundle case: US$345.99 at a shop, US$246.89 on TCGplayer). They were real shop prices, well under the other shops or under TCGplayer's average of recent sales, and still nothing a buyer should be sent to first.

- **When a row leaves.** TCGplayer's own row, which stands in the same price table one tap away, asks over 5% less (`tcgplayerBeats` in `lib/data.ts`). Inside a twentieth the two are the same price: a one-cent difference is no reason to hide a shop. The US only: TCGplayer sells in US dollars, and prices are never converted.
- **Rows only leave.** The shop is not swapped for TCGplayer's row: a paid row is never called the cheapest, and these are lists of what shops ask. 93 US rows remain on /black-friday, because the list is filled up from the ones behind.
- **Where it holds:** every sale page's list, the seasonal pages' tables, the Deal Finder, the home page's deals and the deals in the alert feed. The pages say so under "How we calculate".
- **A box left up as a pre-order after release day no longer hides the real price.** The list's one row per product took the cheapest listing, pre-order or not; it now takes a pre-order only where no shop has the box in hand (`cheapestStoreOffer`).
- **The first line stays stricter:** it names a deal only when TCGplayer asks nothing less at all (`worthNaming` in `lib/home-line.ts`).

`tests/no-deal-tcgplayer-beats.test.ts`. Undo: `tcgplayerBeats` returns false.

## 2026-12-23: Boxing Day sales take over from Christmas Eve

The owner, 23 Dec: "We need to start re theming the site for boxing day", "I don't think any of the Christmas theme is going to
convert to any money as none will be buying at this time", "We want to leverage as much boxing day promotions as possible".

- **The sale calendar (`lib/offer-calendar.ts`, the same file on every site):** `boxingDay` now runs 24 to 26 December in the
  visitor's own time (Amazon AU and many AU and UK shops open their Boxing Day sale on Christmas Eve), labelled "Boxing Day
  sales"; 27 to 31 December is "Boxing Week" (`afterChristmas`). The bar under the header (`OFFER_BAR_PHASES`) now shows on
  Boxing Day, through Boxing Week and in the January sales' first week (`newYear`, 1 to 7 January), still without the paid button.
  On a site with a Boxing Day page the bar links it on Boxing Day too (`hrefs.boxingDay`).
- **The Christmas look ends on 23 December** (`lib/season.ts`): the hat, the red and green line and the gift card go on Christmas
  Eve, three days early. No palette, snow or new decoration replaces them: the winter look test (wt1, 21 Dec) lost buy clicks.
- Copy says only what is true: Boxing Day sales, our own prices today, TCGplayer's standing offer. No invented discount.
- Undo: `if (d >= 24 && d <= 26)` back to `d === 26`, `OFFER_BAR_PHASES` back to the three sale days, the Christmas window back to
  26 December. Pinned by `tests/offer-calendar.test.ts` and the season tests.

## 2026-12-23: Every file a link picture opens is named in next.config.js

On 22 and 23 December Rift Compare's links to its posts, sets and lists showed no picture for 15 hours: a release had not packed the
typeface with the functions that draw them, and each answered with an error. Next packs a file with a function by itself only when it can
follow the read in that function's own code. The Hot 100's picture opens its typefaces and the logo in shared code (`lib/og/list-card.tsx`),
and a trial build of today's main packed none of the four. The picture is drawn at each release, so it stays up; its daily redraw would
have failed.

- `outputFileTracingIncludes` now names them for every `opengraph-image`. A trial build holds all four.
- `tests/picture-files.test.ts` follows each drawn picture's code and fails when it opens a file that is not named there.

## 2026-12-23: The sale pages fit a phone, your own country first

The bar on every home page leads to /boxing-day from 24 to 31 December and to /january-sales in the new year. On a phone those pages were six
tables 520 px wide: the store and the saving lay beyond the screen's edge, and in the UK section the price was cut in half.

- **One row a deal** (`components/SaleRows.tsx`), the same on a phone and a computer: photo, name, store, "middle of 28 stores: £149.99", the
  price and how far under it is. A row opens the product's page, where every store stands.
- **The visitor's own country first** (`components/YourCountryFirst.tsx`). The page is one file for everyone and began with Australia for all.
  A small script marks the visitor's country while the page is still being read and CSS puts that part on top, so nothing moves; the words
  keep their order for search engines. The rule (link's region, saved choice, time zone) is `lib/visitor-market.ts`, which the header's market
  button now uses too. A country with nothing to list is one line at the end.
- **What people open most, first**, 24 a country (`rankBy`), as the page's first line already picked its deals. The old order was the widest gap in
  money: cases of A$1,900 that nobody asks for.
- **Nothing that is not out yet.** Five of the 24 rows "under TCGplayer" were pre-orders for February and April, on a page that says every price
  is in stock.

The Black Friday page keeps its cards and filters (`SaleDeals.tsx`). `tests/sale-rows.test.ts`, `tests/visitor-market.test.ts`.

## 2026-12-24: A deck without its box, a torn box and card sleeves are not the sealed product

Sister rows mostly arrive without a title, so nobody asked what the shop's own link says. The cheapest US shop on two Yu-Gi-Oh! decks (and the
only one on a third) was a "LOOSE DECK [NO BOX]"; the cheapest Canadian shop on Brilliant Stars' trainer box sold it as "dents & dings discount",
and Lorcana's 65-pack card sleeves sat under the set's booster pack at US$6.99. `notAsSold` in `lib/import/wrong-product.ts` refuses them, for
sister rows and for all three ways our own crawl takes a listing: `no-box` (decks only), `damaged` (seal ripped, dented, dents and dings, flawed,
imperfect box), `no-wrap` (no shrink wrap) and `sleeves` (booster packs only). It only refuses. Read against all 151,712 committed store links: 26
rows go, every one read by eye, 18 in stock and 6 the cheapest in their country; no sound listing among them.

- **A title beats a link.** Shops reuse a link for another listing, so with a title the link is not read, and a `-copy` link is never judged.
- **Looked bad, was the product (shop pages opened):** links saying "ticket only", "box break", "live stream break" and "rip or ship" had a sealed
  box or pack behind them. Those words are not refused. "No box topper", "no promo" and "display case" are not either.
- The price charts keep the past days of these rows; not corrected here.

## 2026-12-24: eBay titles, read again a day after the rules

All 895 US rows that changed since the title rules of 22 December were read by eye. Twelve were not the product or likely not (the rows of 22 December:
one in six). Each now has its real title in `tests/ebay-title.test.ts` and a rule in `lib/import/ebay-title.ts`; run over all 2,911 saved rows they refuse those
twelve and no other:

- **A seller's own bundle** on a Booster Bundle's or a Bundle's page: two blisters, two battle decks, two Jumpstart packs, and "Pack Bundle … 5-Pack"
  or "3-Pack" (a booster bundle of five packs or fewer is not one).
- **Several, or something bigger:** "8 Yu-Gi-Oh Star Pack …" (a count in front of the game's name), and Magic's Commander Kit on the Commander Deck's page.
- **The second of its kind:** "Ultimate Edition II"; "Re-Print" on the page of the First Edition.
- **Opened or broken:** "RIP LIVE ONLY", "Top Seal Tape Broke".
- **A Japanese set** ("Raging Surf sv3a") on the page of the English Scarlet & Violet case. A game's list now knows the set names of the same game's
  list in its own language, by their whole name, and only where two of the words are no series' name.

From YGO Compare's rows of the same day, for the Yu-Gi-Oh! list here too: two words run together ("DUELISTPACK JADEN YUKI 2"), the first and the second
sold at once ("1 + 2nd Haunting"), and a print run said in the title that only another page's name states ("Unlimited").

Left: "Shining Fates Pikachu V Collection Box" on Pikachu V Box. That set is not in our catalogue, so nothing here can tell its name from praise.

## 2026-12-24: With no TCGplayer price, the other shops are the upper limit

A store price over four times TCGplayer's market is left out. A product TCGplayer has no market for (179 of the 5,032 today, launches and reprints)
had no upper limit at all: US$180 was the only US price on the 30th Celebration 2-Pack Blister, which 32 shops elsewhere sell at about US$27; a
display of eight stood on Yugi Muto's single deck; sold-out rows at CA$9,999 and CA$999.99 stood on five products. Our eBay estimate is taken from
the cheapest store, so it repeated the first.

- `overPeers` (`lib/import/sanity.ts`): with no market, a row over four times the median of at least three other shops that have it in stock goes. Every
  country's shops count, in US dollars, because a launch often has one shop in a country; one shop with two country sites on one host is one shop.
  Sold-out rows are judged and never count. It only refuses, never runs where TCGplayer has a market, and does not see a row `underPeers` took out.
- Read against all 151,912 committed rows: 19 go, on eleven products, four of them in stock and two the first price in their country. The next dearest
  row that stays is 2.8 times its peers, so nothing sits near the line. Every one was read: boxes on a pack's page, displays, placeholders.
- **Not caught:** CA$144.95 on a Malevolent VII pack. Only two other shops have the pack in stock, too few to judge by.
- **Looked at and left: a link that names another set.** Of eight shop pages opened, six had the right product under a reused link and one shop had
  misnamed its own deck; one was another product (The Chronicles Deck on the old Spirit Charmers Structure Deck). A link's set name proves nothing.
## 2026-12-21: Technical SEO audit: pre-order pages, hub and store titles (owner's audit brief)

Owner, 21 Dec: a three-phase technical SEO audit (indexing and crawl, rendering and structured data, links and thin pages) with safe
fixes. Crawled on a local production build (the container cannot reach tcgprices.app): all 2,221 sitemap URLs answer 200, name
themselves as canonical and carry no noindex; robots.txt blocks only `/api/`, `/go`, query strings and the singles API; h1, prices
and links are in the server HTML; Product JSON-LD is an AggregateOffer of US store offers only, no ratings. Changes:
- A released set's `/preorders/<slug>` page repeats its `/sets/<slug>` page (same products, prices and "<set> Booster Box Prices"
  title; 16 of 53). Once the set page is indexed the pre-order page is `noindex, follow` and leaves the sitemap
  (`preorderDuplicatesSet`, lib/preorders.ts). Upcoming releases keep theirs. Live for visitors; no URL changes.
- Pre-order pages of games a sister site ranks for (`SISTER_RANKED_LINES`: OP18, ME06, Into the Inkdark, Legacy…) were indexable while
  those sets' product and set pages are not: they follow the same rule now (`preorderIndexable`). Sitemap pre-orders 53 -> about 30.
- Pre-order titles name the set's own game ("Palworld TCG Eternal Ascent Booster Box Pre-Order Prices", was "TCG BP03: ...").
- Sealed hub titles: "Lorcana Illumineer's Troves: Prices by Set" (the game that owns 80%+ of the type), else "TCG Booster Boxes:
  Prices by Set"; they read "TCG illumineer's troves by set and price".
- Store page titles printed the site name twice ("... (Canada) | TCG Prices | TCG Prices"): the layout's template already adds it.
- The singles sitemap listed `/singles/about`, a 301 to `/about`; removed.
Held until the core-update freeze ends (25 Dec): titles and indexing changes, merged with the shared-engine PRs (#456).

## 2026-12-21: The 200 price-checker pages stay out of Google for now (owner's card, SEO audit)

The technical SEO audit found the 200 indexable `/tools/is-this-a-good-price/<slug>` pages (PR 464) repeat each product
page's store prices under a second URL, on a site Google already rates low (about one impression a day). The owner picked
"Hold them out for now" (22 Dec). `GOOD_PRICE_PAGES_IN_GOOGLE` in `lib/good-price-list.ts` is false: every checker page is
held back from Google (`robotsFor("not-google")`, robots-meta.ts, so Bing and other engines may still list it) and none is in the sitemap. The pages stay live and linked, and the gp1 test is untouched. Turn the switch
back on once TCG Prices earns impressions again; `tests/good-price.test.ts` pins it off.

Robots for the audit's holds (22 Dec, after `robotsFor` landed in 484): a sister game's pre-order page and the 200 price-checker pages
are `not-google`; a released set's pre-order page that repeats its indexed set page is `nobody` (`preorderListing`).

## 2026-12-25: A bold Boxing Day deals block, with its own eBay and TCGplayer tiles

Owner, 25 Dec 09:40Z: "boxing day deals need to be more fancy and more ads for the websites to maxiamise our earning potential - we
dont want to miss it". From 24 to 31 Dec (`lib/boxing-push.ts`: Boxing Day while any of Kiribati, Australia, the UK, the US East or
Hawaii is on 24-26 Dec, Boxing Week after) the home page shows a red band right above "Today's top deals" and the /boxing-day page
leads with it: today's real counts (sealed products US stores sell 8%+ under TCGplayer's market price, the biggest gap, the cheapest
of the four shown) and a link to every deal, then the eBay and TCGplayer tiles, labelled Ad, read under the page tag `boxing`
(`InlineAds` `boxing` prop: the one mount drawn while `INLINE_ADS_ON` stays false). Browser-only tiles with their height reserved,
nothing fixed or over the page, no pop-up, no "was" price. The band's title is a `<p>`, so the h2 outline is unchanged. It switches
itself off on 1 Jan. Read the `boxing-*` clicks on 27 Dec and 2 Jan; delete `BoxingDayDeals` after the sales.

## 2026-12-25: The full-screen hero and scroll motion

Owner, 25 Dec: "I like the old hero was better, where it's just one massive screen, and it filled up the entire screen. And I want
more scroll animations ... whilst keeping our ads there as well". Ported from DexCompare and MTG Compare (their DECISIONS.md, same
day). This reverses the dark banner panel of 28 Nov and the "no glows, nothing rises on scroll" line of the clean look (22 Dec).

- The hero fills the window under the header. Same h1, sentence, search and pill; under them a hand of up to five real products, the
  most opened one of each game with its cheapest price in the visitor's market (`lib/hero-hand.ts`), fanned out by the scroll. The
  ways in sit in one bar at its foot.
- One block of `globals.css`, `show:start ... show:end`: blue, cyan and yellow light behind the hero and, softer, behind the top of
  every other page; rows, tiles, guides and price tables settle into place as they come into view. It uses CSS scroll timelines:
  no script, transforms only, never opacity, so nothing is ever hidden from a crawler or a browser without them. Reduced motion
  turns all of it off. Delete the block to undo the look.
- The page's column is narrower than the window, so the hero's light runs out to the window's edges and `#main` clips it.
- Removed: the banner panel (`Showcase.tsx`, `.store-hero`), the painted hero art (`public/art/`) and their CSS.
- Unchanged: URLs, titles, h1, h2 outline, JSON-LD, ads, paid rows, the Boxing Day band above the hero until 1 Jan. This site runs no
  giveaway round now (owner, 2026-12-03), so the home page shows none.

## 2026-12-25: Bronze, Silver, Gold and Diamond, and a Premium drop-down (owner)

Bill, 25 Dec 2026: "It should be bronze. Bronze is free tier. Bronze, silver, gold, and then diamond ... diamond is the LGS functionality, and it
should be quite a lot more expensive", "silver should start at our lowest price currently", "a drop-down menu of premium ... for all of our websites".

- **Plans.** Silver is what Premium was (US$4.99 a month or 39.99 a year, 5.99 / 49.99 for new subscribers from 1 January 2027); Gold US$9.99 / 79.99;
  Diamond, for game stores, US$79.99 / 799.99. The shared account at RiftCompare bills them; a member keeps what they pay for. Passes give Silver.
- **/premium** is the shared plan page (`components/plans/`, the same files on every site; `lib/plan-config.ts` is this site's own words).
- **Eleven tools** at `/premium/<tool>` (noindex): Movers Board, Momentum Score, Steady Climbers, Budget Risers, Vanishing Stock, Price Gaps, Floor
  Finder, Set Heat, Store Match-up (Gold), Store Pricing Report, Stock Gaps (Diamond). Everyone sees the first five rows.
- **Data: independent stores' own prices only.** TCGplayer's, eBay's and Amazon's terms do not allow a paid tool built on their data, so their rows
  never reach these files (`NOT_A_STORE`, `tests/gold.test.ts`). `scripts/gold.ts` folds each price update into `data/state/store-history.json` and
  writes `data/public/gold-<MARKET>.json`. The history was seeded from `data/store-lows/` (prices from 16 November) and from the price files in git
  (store counts since mid December). The ops check "Premium tool files" is red when they are over four days old.
- **The header and the phone menu** carry the Premium drop-down with every tool. The cheapest price and every price row stay free.

## 2026-12-25: a TCGplayer price stays in US$ in every region (owner)

Owner: "even let's say if rifcompare is in Australian mode ... you can only buy it in USD and it ships to Australia. We should keep the
USD there. Like we should indicate it like in the native currency." TCGplayer's ad tiles (rails, inline block, phone strips, dock,
takeover, deals bubble) show the US$ price TCGplayer charges, written "US$" outside the US, and say so in the block's note. This reverses
the ≈ conversion of 2026-12-10 (his earlier ask); a price in a currency the shop does not charge is not a price anyone pays. The history
chart's TCGplayer line is still converted, and labelled so: two currencies cannot share one axis. `tests/ad-native-currency.test.ts`.

## 2026-12-25: The sitemap offers fewer, better pages with true dates (owner: "completely redesign the way we get SEO"; "make sure we redesign the other sites too")

- **Pages for shops, partners and lawyers are not offered** (contact, creators, widgets, embed, advertise, list your store, legal), nor the Black
  Friday and Cyber Monday pages outside 1 October to 7 December. They stay live, linked and allowed. One list: `lib/sitemap-rules.ts`,
  `tests/sitemap-rules.test.ts`.
- **A date is the day something changed.** Products already carried theirs; set, pre-order and type pages said "today" and now carry their
  newest product's.
- **Shop pages are not offered.** There are 222 and Google had shown none in 90 days. They stay live and linked.

## The sign-in page: a pale, drawn panel and a Google button that is there from the start (2026-12-25)

Owner: "I hate the block on the left where it's just one solid color … it should be a lighter color … even in like dark mode". The panel beside the sign-in form is pale in both themes, with drawings (`JoinArt.tsx`: sealed boxes, cards, an alert envelope) on layered washes of colour; its palette is the `--join-*` list in the `join:start … join:end` block at the end of globals.css. Never one flat colour, never red. On a phone the form comes first and the panel after it.

Owner: "continue with Google always takes a couple milliseconds longer to load … it needs to be the same size". Google's script draws its button inside an iframe, late and at most 400px wide. So our own "Continue with Google" link, the same size as Discord's, is in the page from the start and works by itself (the redirect sign-in); once Google's in-page button has loaded it is laid over the link at the same size (`GoogleLayer.tsx`), and nothing moves. `tests/signin-page.test.ts`.

## The product lists: the photo is the tile (2026-12-25)

Owner: "the other pages can be designed so it's much nicer … probably a better one for SEO as well … we got to redesign all the other pages". On
the sealed, type, set and sets pages: a product is its photo on a lit plate, no box around the plate, and the plate's floor takes the colour of the
product's shape (`shapeOf`, `components/list/TypeArt.tsx`). Product types are pills with a small drawing of the shape (ours, never a maker's box). One
slim bar that stays under the header holds the search, the set, the year and the sort. `WallView` switches between pictures and a price list (CSS from
`html[data-wall]`, remembered in the browser). The sets page shows each game's newest sets as photo tiles and the rest as rows (`list/SetWall.tsx`).
All of the styling is one block in `globals.css`, `wall:start … wall:end`.

Unchanged: every URL, title, h1, h2 and JSON-LD, the ads and their places, the filters and what they do.

Long lists are sent as one line per item (`lib/pack.ts`, `lib/tile-pack.ts`), and a folded card's photo, stock line and button are drawn once the page is
awake; its link, name and price stay in the server's HTML. /sealed/booster-box: 1,033 KB of HTML live before, 694 KB; /sets: 1,525 KB before, 1,054 KB.

## 2026-12-25: US visitors read "After-Christmas deals", not "Boxing Day"

Owner: "I'm really focused on the US." Americans do not shop "Boxing Day"; the days after Christmas are after-Christmas sales. The deals
band and the offer bar keep their dates, deals, links and placements, and only the name changes for the US (`pushForMarket` by the
market on the page, `usTimeZone` in the offer bar, which knows no market). Canada and every other market keep Boxing Day and Boxing
Week. The page stays `/boxing-day`. `tests/boxing-push.test.ts`.

## 2026-12-25: /premium is a member's dashboard (owner)

Owner: "for users who are already premium ... Can we design the premium dashboard a bit better? And like when they click premium, they
immediately enter the dashboard, and then within the dashboard, they have the option to like change the plan as well."

- **A member's /premium is their home** (`components/plans/MemberHome.tsx`, the same file on every site): their plan and its next date, four
  counts and a board from today's Gold file, their own watches, and every tool their plan opens. A visitor and a free member still see the plans.
- **Premium goes straight there.** In the header the word is a link for a member (hovering still opens the list of tools); the phone menu
  opens with "Premium dashboard".
- **"Change plan" opens the plans in place.** Up to Gold, over to yearly, down from Gold to Silver, and keeping a plan that is set to end all
  happen on the subscription the member already has, behind a second press that says what happens to the money. Never a second checkout.
  RiftCompare's `/api/sister-premium/plan` does the step and says which steps are open; a step it does not offer is not shown.
- A Silver member sees the free top rows of the Gold tools, labelled so. Only shops' own prices and shop counts, as in the tools.

## 2026-12-25: Product, set and guide pages: the photo leads

Bill, 25 Dec: "Now we've got to focus on our other pages ... So yeah, we got to redesign all the other pages of our websites now
that we got the homepage right."

- **Product page.** The photo stands on a bright plate with a soft shadow, bigger on phones, and the price is the largest figure.
- **Set page.** The header has no box; the set's own products are fanned beside its title when three have a photo. The quick-buy rows
  carry larger photos.
- **Guide page.** Its product photos sit on a light gradient instead of a grey box.
- **Unchanged:** addresses, titles, headings, structured data, price tables, paid rows and their order, ads.
- Styles are one block, `stage:start ... stage:end`, near the end of `globals.css`.

## 2026-12-25: A click answers at once

Links are never fetched ahead (cost), so between a click and the new page nothing on the screen moved. Measured on the live site from
a US runner: 0.2 to 0.5 s on a desktop, 0.6 to 1 s on a mid-range phone, longer from Asia. `src/lib/click-bar.ts` is an inline script
in `<head>` that draws a thin bar in the brand colour from the click until the address changes. It waits 120 ms first, so a quick page
never flashes it; it is fixed, so nothing moves; it stays still for visitors who ask for less motion; and it draws nothing for the
quick view, a button inside a tile, a new tab or another site. No library, no request, no prefetching. Rift Compare and OP Compare
already had one. `tests/click-bar.test.ts`.

## 2026-12-25: a Boxing Day guide that answers "is it cheaper than Black Friday?"

Owner: "We need some boxing day guides to capture SEO for our websites that should be indexed ASAP". `/blog/boxing-day-tcg-deals-2026`
is one address for both names of the sale: Australia, the UK and Canada search "Boxing Day", the US "after Christmas". A list of deals
is already on `/boxing-day`; the guide answers the buying question instead, from our own daily store prices (`data/store-lows`), per game
and country (`lib/black-friday-check.ts`, tokens `{{study:blackfriday}}`, `{{study:blackfridayboxes}}`, `{{bf:US}}`). A gap of 40% or more
is left out as a changed listing, and a game needs 15 products in a country. The shops' sale terms were read on their own pages on
25 December and carry that date. The two pages link to each other.

## 2026-12-23: One Piece products ask to be indexed here again

The rule of 2026-11-18 holds a game back from Google while its sister ranks, and says to reverse a line when the sister stops. OP Compare
stopped two days later: about 240 Google impressions a day on 19 November, 36 on the 20th, under 10 since, nearly all for its own name. So
neither site was showing One Piece boxes to anyone.

- `op` is off `SISTER_RANKED_LINES`. A One Piece product must still pass the normal gate (two stores in stock and a market price, or Search
  Console already shows it), and its sets follow their products. Magic, Pokémon, Lorcana and Riftbound stay held back: their sisters rank.
- This is no promise of a return: games we never held back fell here on 25 November too. It only stops us hiding these pages ourselves.
- Undo: put `op` back, if OP Compare ranks again for its products.

## 2026-12-25: One lost script file no longer blanks the page

Google's live test of a DexCompare page (same engine, 25 Dec) came out as an empty `<body>`: two script files did not load and React wiped the page the
server had sent. `lib/keep-page.ts`, an inline script first in `<head>`, keeps the page as sent when a `/_next/` script fails and puts it back if it is
wiped. Every browser gets the same; it does nothing while nothing fails. Not proven to be why Google leaves our pages out. `tests/keep-page.test.ts`.

## 2026-12-26: AI assistants are told an unreleased set is a pre-order

The app inside ChatGPT and Claude has two tools. `get_sealed_prices` said every shop's price for a set that is not out is a pre-order
(`priceOf` sees to it), but `search_sealed_products` read the summary file and repeated only what the shop's listing said, so Pokémon Flowing Fists
(out 6 February 2027) came back as in stock today. The search now asks the set's release date too. `tests/mcp.test.ts`.

## 2026-12-26: the Premium button on a phone

Owner: "the premium button on mobile is still a bit glitchy". Tapped on every site in an iPhone browser. Rules that came out of it:

- **An open menu survives a small scroll.** It used to shut after 3px, which is a thumb resting on the screen. It shuts after 80px of page scroll, a tap outside, Escape or a second tap on the button.
- **On a phone the menu is a sheet from the header to the foot of the screen.** Its own list scrolls, never the page under it, and "See Premium plans" stays in reach above any bottom bar.
- **A star button opens the same menu;** it does not jump to the plan page. The button never sits on another control or disappears on a common phone size.
- Check it by tapping and scrolling at 360, 393 and 430px, not from a photo. `tests/premium-menu-phone.test.ts` pins the parts a test can read.

## 2026-12-26 — /boxing-day opens as a poster, with its own link picture (owner)

Owner, 26 Dec: posts must link to "a Boxing Day like landing page … very nice, very cool … very understandable, and very artistic and graphic", and
"the link thumbnail should also mention Boxing Day". The address is unchanged and the day's live deal lists stay under it.

- `components/boxing/` draws it (the same files on every card site; styles in `boxing.css`, imported by the page, never by the component).
  `content/boxing-day.json` holds each product's cheapest in-stock shop, read on the shop's own page on 26 December, beside our lowest price of
  Black Friday weekend. From 27 December 06:00 UTC the site's own lowest price stands in (`withLivePrices`); one far from what we read is left out.
- Never a "was" price, a countdown or a converted price: a higher price says so ("Cheaper on Black Friday").
- `/bd26/link.jpg` is one fixed picture (the open box, "Boxing Day", the site's name) and names no price. The cut-out product photos in
  `public/bd26/` are drawn once for this page, like the other share pictures; product pages still hotlink theirs.

## 2026-12-26: Elite Trainer Boxes, Bundles, Commander decks and Blister packs get their list pages

About 540 products were of a type missing from `SEALED_ORDER`, so they had no `/sealed/<type>` and no `/games/<game>/<type>`, no chip and no
menu link. The four types are in now. Google has trusted this site little since November and needs fewer list pages from us, not more, so
the four cross-game hubs, and the same types of a game a sister ranks for (`SISTER_RANKED_LINES`: Pokémon, Magic, Lorcana, Riftbound), are
held back from Google alone (`robotsFor("not-google")`) and out of the sitemap; people, Bing and the AI indexes get them. Any other game's
follow the rule every type hub follows (`GAME_TYPE_MIN`). Nothing changed for the older hubs. `tests/type-hub-index.test.ts`. Revisit when
the site's impressions are back.

Same day (owner: "make each thumbnail a different graphic rather than a standard one"): this site's link picture is its own drawing (`public/bd26/link.jpg`), under a new file name so no app keeps the first one. Never reuse another site's.

## 2026-12-26: four more kinds an eBay title can give away

All 2,656 eBay rows shown on 26 December were read again by the words sellers add to a product's name, and the 152 far under or over market by
eye. The eleven wrong ones of 24 December were gone; five new ones stood first on their page: a three-card fun pack as the Pitch Black and the
Lost Origin booster pack, a display of checklane blisters as the Chaos Rising booster box (US$119.99 beside US$175), a seller's own "2 Pk. Bundle"
of two products as the Destined Rivals booster bundle, and an event's basic-land kit as The Hobbit's prerelease pack. `ebay-title.ts` refuses the
four kinds now ("Pk" and "Pks" are read as packs), each with its real title in `tests/ebay-title-sellers.test.ts`. "Booster Box (+ 2pks)" stays: it
is the box, and two packs with it. The stored rows go at the next import.

## 2026-12-26 · The phone header is one row, and Premium is one steady button

Owner: "Premium is still super glitchy on mobile phones and also I don't want two rows for the header. Fix pls".

- The header was already one row on a phone; only the button changes here.
- What glitched: the button was a `<button>` until the account answered, then a wider link in its place, so it moved under the finger
  and a tap in between was lost; and its panel was fixed inside a blurred header, which is the box such a child is placed in.
- `PremiumMenu` is now ONE link for everyone, the same width before and after the account answers (this browser remembers the last
  plan). For a visitor a tap opens the list; a member goes to the dashboard. A tap before the scripts arrive still leads there. The
  list hangs from `<body>` and on a phone is a sheet under the header with its own scroll. `tests/premium-menu-phone.test.ts`.

## 2026-12-20: Every game with its own site of ours is noindex here (owner's card)

Owner, 20 Dec, asked whether sharing engines hurts the flagships; the read (Search Console to 18 Dec, code) found no sign of that,
but found pages two of our hosts ask Google to index for the same product: SWUCompare and FabCompare copy this site's swu and fab
lines one for one (101 of 101 and 149 of 149 product slugs, same store prices), and YGO, Gundam and Cyberpunk Compare carry the same
sealed products as this site's ygo, gun and cp lines. The owner tapped "Noindex copies, keep engines".

- `SISTER_RANKED_LINES` (lib/indexing.ts) gains cp, swu, fab (op came off on 2026-12-23, tcgcompare #526): mtg, pkm, pkj, lor, rb, cp, swu, fab. Their product and set pages stay live and followed, noindex, and out of the sitemap; the
  impression guard does not restore them. Game hubs are unchanged.
- ygo and gun were on the PR and came off before it merged (owner's card, 2026-12-23, "Yes, keep them in Google"): YGO and
  Gundam Compare get about one Google impression a day, so by the 2026-11-18 rule this site's pages are the ones Google can still
  show (about 300 pages). Bandai's games (ua, dg, fw) merged into this site and stay indexable.
- Merged after the December core update's rollout ends. `tests/set-index.test.ts` pins the list.

## 2026-12-27 · "Suggested for you": the pop-up comes back friendly, with no timer, and minimises to the side (test sg1)

Owner, 27 Dec: pop-ups may be good after all, without a timer, "more friendly, like, you know, suggested products for you", and "something
that like people can minimize off to the side" on phone and PC. No earlier pop-up was ever compared with its absence on total earnings, so
this one is.

- `lib/suggest-panel.ts` (rules, storage, the test's dates) and `components/SuggestPanel.tsx` are the same files on RiftCompare, DexCompare,
  MTG Compare and TCG Prices; `components/SuggestedForYou.tsx` is each site's own tiles: the sets this browser opened first, then what is
  popular. The list of what was opened stays in the browser. US visitors get TCGplayer, everyone else their own eBay.
- It opens itself once a visit, never on the visit's first page, never on top of one of the page's own buy buttons (it waits as a tab until
  the button has scrolled away), never while typing or beside another prompt, never for Premium members. No timer, no backdrop, no scroll lock. Minimised or
  scrolled past, it is a tab on the right edge; closed, it is gone for the visit; "Don't show again" is for good.
- Test sg1 (`sg1p` phones, `sg1d` desktops), 29 Dec to 11 Jan, half the visitors get nothing. Both arms are counted from the visit's second page.
  It is judged on buy clicks and estimated earnings of the whole visit, never on the panel's own clicks: earlier pop-ups mostly moved sales
  from the price rows. After 11 Jan nobody sees it unless the test is won. `?sfy=1` shows it at any time, uncounted.

## 2026-12-27 · Boxing Day look off, and the in-page ad where people decide

The owner, 27 Dec: "boxing day is now over so the sites should now go back to default theme with smarter ad placements".

- **Look:** the Boxing Day and Boxing Week dressing ends on 26 Dec (it was set to run on to 31 Dec, then a January sales bar). The deal band and its ad row on the home page are gone; the usual hero leads again.
  The `/boxing-day` and January sales pages keep their addresses and plain text links: Reddit posts point at them.
- **Ads, what was wrong:** the side rails and the phone top strip went off on 21 Dec, but the in-page TCGplayer block still hid itself on
  phones (for the top strip) and on wide windows (for the rails). Neither was there, so those visitors had no in-page ad at all.
- **Ads, now:** the block hides only while another TCGplayer block really shows (`phoneTcgHide`). On a product or set page it leads with
  that set's own products and names the set when three or more are from it, else "Popular sealed". One block a page, moved from the very end to
  right after the prices (product) or the products (set). Never above prices or content, never beside a buy button, never floating.
- **Kept off:** the top banner, the side rails and the eBay strips. Tags are unchanged (`<page>-phone-tcg`), so clicks compare by date: before 27 Dec
  against after. No A/B test.

## 2026-12-27 · Google sees a small site here too

Bill, 27 Dec: "we need to completely redesign it using Opus, as our current strat is not working" (our SEO and AI-answer strategy). The
same change as DexCompare's (CompareEmpire #806).

- **Why.** Google takes our sites out of its results whole, within a day or two, not page by page. This one went on 26 November and has not
  come back. It had 1,692 addresses in the sitemap for about 1,100 products, and a set here has about one booster box, so a product, its
  set and its type list said much the same thing.
- **What.** `lib/google-core.ts`: Google is shown about 250 pages: booster boxes of the last 24 months' sets that 8 or more stores have
  (or that Search Console already shows people), the booster-box lists and hubs of games with no site of their own, sets still on
  pre-order, the guides and the tools. Set pages, packs, decks, singles and the sister games' hubs are held back from Google ALONE.
- **What does not change.** Nothing is deleted, moved or unlinked. Every page stays open to Bing, ChatGPT, Brave and the rest, and
  IndexNow now sends them the game and type lists the sitemap no longer holds. `cardIndexable` is still the site's own standard for a page worth
  reading (the good-price list uses it); `cardInGoogle` is the narrower one.
- **`/price-report` opens to the assistants.** It was noindex for every engine; they quote dated reports, so it is now held from Google only.
- **Not proven.** Pruning alone has brought none of our sites back so far. Little is at stake: about three Google clicks in recent weeks.
  Undo with `GOOGLE_CORE_ONLY = false`. Read on 24 January 2027 and after the next core update.

## 2026-12-28 · One site per game in Google: this one, for Yu-Gi-Oh! and the Gundam cards

The owner's card, 28 Dec: "Yes, one site per game" (YGO, SWU, Fab, Gundam cards and release-date product pages hidden from Google only;
links between our sites stop counting; all stay open, and it can be undone). Why: a dozen of our sites carry the same prices of the same
products and mostly link to each other, and Google has taken most of them out whole. That this is the cause is our best reading, not proven.

- **Links between our own sites are `nofollow`** (the sister row under the home hero, the footer cluster and `/our-sites`, the game hubs and the comparison page). They look and work the same for people. Rift Compare's change waits for
  February (its release push). Undo: take `nofollow` off again; the tests that pin it say where.
- **The ten Yu-Gi-Oh! guides are ours again:** they named ygocompare.com as their home (`canonical`), which Google can no longer show. They
  now name themselves and are in the sitemap (`content/blog/index.ts`).
- YGO Compare and Gundam Compare's card pages carry a noindex for Google alone; this site keeps the prices of both in Google.
- **After 4 January** SWUCompare and FabCompare follow (their `lib/google-site.ts`). The same day take `"swu"` and `"fab"` out of
  `SISTER_RANKED_LINES` (`lib/indexing.ts`), so their set pages here can take over.

## 2026-12-28: Filters are all in view on a phone

A RiftCompare visitor on a phone could not get at the card filters ("il est plutôt difficile d'accéder aux différents filtres des cartes en
haut"). Checked on every site at 360 and 390px: the rows of pills over the lists scrolled sideways with a hidden scrollbar, so only two or three of them showed and nothing said there were more (on a mouse, some could not be reached at all). Bill asked for the fix on every site at once.

A row that does not fit now ends in a "More" button that opens all of it, wrapped (`src/components/MoreRow.tsx`); a row that fits has none.
Nothing moves on load, every link stays in the HTML, headings and addresses are unchanged. Not chosen: wrapping every row from the start,
which pushed the products down up to 400px. A new row of pills goes inside `MoreRow` (`tests/filters-in-view.test.ts`).

## 2026-12-28 · "Suggested for you" gives way to buy buttons at every width

Asked by the ExCo before test sg1 starts: the panel must not cover the best-price button. Measured on built sites by scrolling product pages:
the card only looked for buy buttons at the moment it opened, so a short scroll brought them under it up to 1440px wide and on phones (from
1840px it stands beside the page and covered none), and the small tab lay on price rows' buttons at 1280px and on phones.

- A card that opened itself becomes the tab as soon as a buy button is under it, and it opens only with none just below the screen either
  (`CLEAR_BELOW`). The tab hides while it would lie on one. A card the visitor opened stays until they minimise it or, on a phone, scroll on.
- After: no buy button covered at 390, 1280, 1440 or 1920px on RiftCompare, DexCompare, MTG Compare and TCG Prices. The price is that the
  card shows less on pages full of prices, on phones above all; sg1 counts both arms alike, so its result stays fair.

## 2026-12-28 · TCG Prices gets its own page engine and a full redesign

Owner, 28 Dec: "completely redesign tcgprices.app and get it to look a lot more clean and usable. I want tcgprices app to be its own
flagship with its own engine". Until now its pages were the Dex / MTG look with several rounds of overrides on top. The data side (import,
matching, vetting, eBay pass, short Google list) was already this repo's own and is unchanged.

- **One stylesheet, `src/styles/shop.css`**, holds every layout: header, menu, tiles, home, lists, sets, product page, price table. The old
  blocks it replaces are deleted from `globals.css`, with `GameBar`, `GameMarquee`, `Neo`, `home/Hero` and `list/PageFan`.
- **Product page:** the price table starts right under the name and the best price; photo, price alert and facts stand beside it. The best
  price is worked out on the server and sent as one row a market, so the page is no heavier than before.
- **Home:** one full-screen hero with the search in it and slow columns of real products, then best sellers, games and guides. The fifteen
  game-and-type links it lost are still on the game pages.
- **Lists:** quiet tabs for the type, filters on one line, one blue buy button. A game page shows 12 sets with a finder instead of a table
  of 70 rows, all still in the HTML.
- **Unchanged on purpose:** every URL, title, description, h1, canonical, robots tag and JSON-LD (35 pages compared old against new), what
  Google is shown, the paid rows' place and small Ad tag, affiliate tags, placements and click events.
- **Tests running now** (`sg1`, `tg1`, `th1`) see the new pages in every arm alike, so arms stay comparable; before-and-after reads across
  28 to 29 December do not.
- The buy-bar rule in the old ad dock never applied to product pages, because no page drew that bar; it is gone.
- Undo: revert the pull request; no data or URL depends on it.

## 2026-12-28 · Wrong-price reports and feedback are saved

- This Vercel project had no `REPORTS_GITHUB_TOKEN`, so `/api/report` answered 503 to everything but a store suggestion. The key is set now.
- RiftCompare's ops monitor is red when a site's key is missing (TCGEmpire DECISIONS.md, same date).

## 2026-12-28 · Premium, quieter (owner)

"i feel like premium has too much now and looks way too flashy. I want it more subtle and the same vibe as mtgstocks". Newer than, and in
place of, the gradients, medals and graphics of 25 Dec. The same change on every site.

- **Header:** plain "Premium" text with a small arrow. The menu is one column of about ten names, a line, then "See Premium plans". The other
  tools are one press away, on the plan page, the dashboard and along the top of every tool.
- **Plan page:** a headline, two lines, the billing switch and four flat cards. Only Gold has a solid button. The full comparison is folded under
  the cards, and the questions are down to four. The art, the photo fan, the ribbon, the medals and "What's inside" are gone.
- **Home page:** one tool, two real rows and two faded ones, one button. No tabs.
- **Dashboard:** a plain heading, and the tools as a list of names.
- **The header's own Premium link** below the menu's width is plain text; its gold pill and star, and the bordered box around "Premium", are gone.
- Plans, prices, what each plan includes, checkout, and every address are unchanged. `tests/premium-quiet.test.ts` keeps the look.

## 2026-12-28 · A shop's own page tells its owner about the Store spotlight

The owner asked for more partners. Cold pitches to shops have brought no paying customer; the shops that were interested wrote to us first. A shop
owner reading their own store page was offered a badge to paste and never told the Spotlight exists. The badge section now ends with two sentences
and a link to `/advertise#store-spotlight`, the same on RiftCompare, DexCompare, MTG Compare, OP Compare and TCG Prices. Existing pages only: no pop-up,
no email, and the order of stores never changes. Read it by visits to `/advertise` and applications in the inbox.

## 2026-12-28 · "We found this cheaper": a region's real finds, picked in the browser

Owner: "if we can tailor ads for them, that slide into the page, or have like something like, we found this product on eBay for you for much cheaper".
`lib/cheaper-find.ts` holds the rules and `/api/cheaper?m=<market>` the list, for the "Suggested for you" panel. It gets no pop-up of its own.

- **What counts.** A real listing at least 10% and 2.00 under the cheapest of two or more shops with it in stock, in the shops' own currency, never a
  pre-order, never under 75% of the shops' median. eBay must state its postage, which is counted, and must beat TCGplayer too. TCGplayer: US only.
- **One shop alone is no yardstick.** Without that rule the largest "savings" were all against a single very dear shop, and some were another product.
- **Nothing about the visitor is sent.** /privacy says the products a browser opened never leave it. So everybody in a market gets the same list from
  the CDN (six hours), and the browser puts what it opened first, then the same sets.
- **How many (28 Dec):** 80 in the US (the list's cap); none elsewhere, because the eBay pass searches the US only. Where there is no real find the panel shows its usual suggestions: never an estimate in its place.

## 2026-12-28 · The quick view opens on the ad listings (owner)

"why did they add listings at the very bottom of the quick view now? They should be at the very, very top ... on the right side, and they should
be above the price rows ... for TCG Player it can be on the left side ... under the image of the product". Replaces, in the quick view only, the
small pair under the rows and "the chart is on the full page only".

- **Computer:** the photo, name and cheapest price with TCGplayer's listings under them on the left; eBay's live listings, a short price history,
  then the price rows on the right. **Phone and tablet:** name, eBay, TCGplayer, history, rows, in one list; the name stays on top.
- **What a tile is:** this product's own listing first, then its set's, then the game's most opened products (`quickAds`). TCGplayer tiles now show its lowest
  listing, not its market price. No new eBay call. A market with no eBay listing takes eBay US's, in US$, and the header says so.
- A block with nothing in it is not drawn. With no eBay listing at all there is one "Search eBay" line, with no price.
- The cheapest price beside the name is the row the table crowns, at the figure that row shows.
- **Single cards:** the set's dearest cards at TCGplayer's market price (labelled so), and a slim "Search eBay" line: we hold no eBay
  listing for a card.
- Unchanged: placements (`quickview-mini-…`), the price rows, their order and Ad tags, and every page's server HTML. `tests/quick-view-order.test.ts`.

## 2026-12-28 · The show on the home page: ads at the very top, products falling into place, one moving section (owner)

Owner: "move the ad positions to the very, very top … right under the hero", "just products, cards falling down … from blurred to unblurred",
the giveaway "just like a very small section on the top right of the hero", "have all of that inside the see what's moving before you buy … and
get rid of the need to have multiple of the same thing", "let's bring back the pop-up ads for non-premium users". Built in this site's own look.

- **Hero.** Today's most-opened products fall from above the window, out of focus, and land sharp on one shelf from edge to edge (three on a
  phone); they sink out of focus as the page scrolls. It replaces the three sliding columns. CSS only (transform and blur); a still picture under
  reduced motion. The giveaway is a small sign at the top right.
- **Ads** (`lib/home-ads.ts`, `components/home/HomeAds.tsx`). In the hero: a display case each side of the words, one TCGplayer and one eBay, a
  two-product strip on a phone. Under it: two shop fronts of up to six products each. Drawn in the browser in a box of the final height, so the server HTML
  carries no ad and nothing shifts. TCGplayer in US$. An eBay price only from a listing the import holds on the visitor's own eBay, read under 26 hours ago;
  with too few, tagged searches and "See price". No traffic gate and never Amazon. New placements: `home-browse-tcg`, `home-browse-ebay`, `home-hero-tcg`, `home-hero-ebay`.
- **See what's moving before you buy** (`lib/home-moving.ts`). Up to six boards that shift as the page scrolls or by tab: movers, vanishing stock, price
  gaps, biggest savings, price drops, back in stock; a board with fewer than three real products is not drawn. The first three read two rows
  without a plan, as in the block it replaced. It took the place of the boxes-and-cases row, today's top deals and the look inside Premium
  (`HomePeek` and its parts are deleted). The US boards are in the server HTML, with links to all booster boxes, all sealed and all deals; the browser draws the visitor's own market.
- **"Suggested for you"** shows to every visitor who is not a Premium member, TCGplayer and eBay taking turns (`suggest-tcg`, `suggest-ebay`).
  Test `sg1` is closed before its first day, so there is no control group; the `suggest` events (version `s2`) still count its use.
- **Unchanged:** URLs, title, description, h1, canonical, JSON-LD, caching. The layout read is `moving-2026-12-28` (`lib/home-layout.ts`).

## 2026-12-28 · "Suggested for you" opens with the finds under the shops' prices (owner)

The owner's "we found this product on eBay for you for much cheaper", in the panel that already exists: no second pop-up, no new prompt.

- **Up to three finds go first** (`withFinds`, `lib/cheaper-find.ts`): what this browser opened, then the same sets, then the largest savings. The
  panel's usual suggestions follow, no product twice. With no find in the market (today: every market but the US) the panel is unchanged.
- **Each find says what it rests on:** its price, "on eBay, shipped" (postage counted) or "on TCGplayer, + shipping", and "15% under shops", which is
  measured against the cheapest of two or more shops. The line under the title says "What you viewed, for less" only when the first find is that
  product. No "clearance" or "steal": a gap between two sellers is not a sale.
- The choice is made in the browser, as /privacy promises. Clicks read as `suggest` {k: click, v: …:<place>-find}.
- **This site has every game,** so a find that is only popular shows to a visitor who has opened nothing yet. Once they have opened something, only
  finds of that product or its set go first, else the panel's usual suggestions (the rest of that set): a Pokémon buyer is not offered another game's deck.

## 2026-12-29 · The home page says what we are (owner)

"I want people to know we are a price comparison website not a store".

- **A line above the headline at every width:** "Price comparison site · N stores" (`components/home/CompareTag.tsx`). Above the h1, not after it: assistants
  keep about 200 characters from the h1, and those stay today's price.
- **Every product in the hero says how many stores its price was picked from** ("lowest of 38 stores"; a phone's side cards say "16 stores"), in the visitor's market.
- The phone lag fixed the same day on the sister sites is not here: this hero was measured at 60 frames a second on a slowed phone.

## 2026-12-29 · A product can have its own release day

Pre-order was read from a product's set alone. TCGplayer files Pokémon boxes that belong to no set under "Miscellaneous Cards & Products",
dated 16 November 2018, so the Pokémon Day 2027 Collection (out 29 January 2027), the Valentine's Day Box (15 January) and the Mega Rayquaza ex
Premium Tournament Collection (12 February) read "in stock" and "came out on 16 Nov 2018", on the page, in the Product markup and in the
AI price connector.

- **`lib/product-releases.ts`** lists such products by TCGplayer id with their own day and its source (ICv2's 2027 calendar), as DexCompare does.
  `releaseSetOf(p)` is the set with that day over it. Anything that asks whether a PRODUCT is out uses it; `setById` stays for the set's own facts.
- **What it changes for them:** pre-order labels, schema.org PreOrder, no place among deals, sale lists or released shelves, the right date in the text.
- **What it does not:** which pages Google sees still goes by the set, so the short list for Google is the same.
- A new box of this kind needs a line in the list. TCGplayer's feed has a `presaleInfo` date the import does not read; it was not checked, so not used.

## 2026-12-29: a set goes by its publisher's release day when TCGplayer's differs

TCGplayer dates Lorcana's Into the Inkdark 5 February 2027, its prerelease day (out everywhere on 12 February, disneylorcana.com), and Cyberpunk's
Edgerunners: Burn Bright 30 June 2027, a placeholder (WeirdCo announced 2 April 2027). TCG Release Dates copies its dates from here.

- **`lib/set-releases.ts`** lists such sets by TCGplayer group id, with the publisher's day and its source; the import applies it, so every date label agrees.
- The pre-order page's "When does it release?" answer says where the day comes from.
- Only a day the publisher itself gives goes in. Never a shop's, a distributor's or a fan site's.

## 2026-12-29: Japanese, Korean and Chinese pages (/ja, /ko, /zh)

Owner: "expand it to like Japanese countries ... China ... and to Korea as well", in their own languages, keeping eBay and TCGplayer.
1 to 28 December: 375 visitors from China (353 of them with no referrer and one page each, so mostly not people; 22 from Baidu), about 70 from
Korea (the most engaged), 33 from Japan.

- **Real local prices, not translations.** `scripts/asia-import.ts` (a step of `refresh-prices.yml`, at most every ten hours, about 25 requests)
  reads shops whose robots.txt lets us: Shinsoku and Toreca Ace (Japan); TCGBOX, TCG24 and Decodeco (Korea); for Chinese readers the ones that sell
  abroad, CARDOTAKU (Japan) and Hobbiesville (Canada). No independent shop in mainland China with readable prices was found.
  Card Rush, Yuyu-tei, Dorasuta, AmiAmi, Hareruya 2, Torecacamp and Card Nyang refuse robots: never worked around. SAMURAI TCG ships to China but
  its box list had no Pokémon, One Piece, Dragon Ball or Gundam, so it is not read.
- **Matching:** about 47 boxes in `lib/asia/catalog.ts`, by set code or the set's own local name, with the printed language beside it (a Korean and a
  Japanese box are two prices). Cartons, graded condition boxes, deluxe, sets, decks and other editions are refused (`lib/asia/match.ts`).
- **Never converted**, so never ranked across two currencies or two printed languages. eBay and TCGplayer sit on top with a small Ad tag in the
  reader's language, never "cheapest". TCGplayer is left off the Chinese pages: it does not ship to mainland China.
- **Whole HTML documents from route handlers** (`lib/asia/render.ts`), not pages: the app has one root layout with lang="en", its header, pop-ups and
  scripts. No script but page counting. One CDN copy a day (`CDN_PAGES`).
- **Few on purpose:** a box with no local stock today is noindex, out of `/sitemap-asia.xml` and has no hreflang. Google alone is asked to wait until
  its read of 24 January 2027 (`ASIA_IN_GOOGLE`, `lib/asia/paths.ts`); Baidu, Naver, Bing and the assistants may list them now. Yahoo Japan uses Google.
- Set names we could not confirm in Chinese are shown in Japanese, never guessed.
- Ops check "Asia shop prices". `tests/asia-pages.test.ts`.
## 2026-12-29 · The plan for being found: one report to quote, and doors open to Asia's readers (owner)

"We need to completely redesign our SEO strategy around TCG prices, based on all of our learnings. Same with the AEO." In December 153 people came
from ChatGPT, 178 from Google, 41 from Bing and 37 from Baidu (Vercel, 1-28 Dec). What earlier entries measured decides the shape: Google judges the
site, so its short list stays short (`lib/google-core.ts`); assistants quote dated reports and rarely product pages; more thin pages hurt.

- **`/price-report` is rebuilt** (`lib/price-report.ts`, `tests/price-report.test.ts`): what a booster box costs in each card game against 30 days before,
  and the boxes that rose and fell most, from our own daily record of store prices. A week's middle price, one standard box per set, four boxes for a
  game's figure. A rise or fall is named only with four stores in stock and a price near TCGplayer's market on both days (a check, never printed): without
  it the list opened with a wrong listing (Radiance at $57.88). `/price-report.csv` carries store prices alone. The table of the dearest sealed products
  and the count per market went.
- **It is shown to Google again** (hidden since 30 Nov): the one page added to the short list. If the reads of 10 and 24 January show it did harm,
  put `robotsFor("not-google")` back and take it off the sitemap.
- **The dated first sentence no longer sits in a `<header>` element** on any page: text readers that strip a page's chrome dropped it with the header.
- **Bytespider (Doubao) and PetalBot may read** everything but `/singles/`, as Meta may. Shut one out again if it passes 20,000 requests a day.
- **`llms.txt`** opens with the report's sentence and lists every game and the singles.

## 2026-12-29 · The free price file holds independent stores' prices only (owner)

Bill's yes to making the free price files shop prices only, as Dex, MTG and OP Compare did the same day. `/prices.json` used
TCGplayer's price whenever it was the cheapest. People reuse this file on their own sites, and TCGplayer's prices are not ours to hand on.

- The file now takes the cheapest in-stock independent store per market (`storeItems` in `lib/price-api.ts`). A product no store has in
  stock in a market has no price there, and made-up alert items (launch boxes) are out: it lists real products only.
- `/collection` and the profile read a new static `/collection-prices.json` with the prices our product pages show, so a member's total
  does not change. It is for our own pages: not open to other origins and not advertised.
- The alert feed is unchanged. `tests/price-api.test.ts` checks every price in the file against a store's own listing.

## 2026-12-29: Gundam by the case (owner: "we must do more and capture the market for Gundam")

A sealed Gundam case sold from a set page's buy block. Cases were hard to find: no list of them on the game's page, and no page said what
one box costs in a case. TCGplayer is often the cheapest seller, and few shops list cases.

- **Every Gundam booster box case holds 12 boxes** (`GameLine.boxesPerCase`): GD01, GD02, GD03, GD05, GD06 and GD07 in shops' own listings (Flip Side
  Gaming, Pastimes, Dave & Adam's, Baruz Card). `lib/case-boxes.ts` gives the count to booster box cases only, never a Deck Build Box, sleeved pack or deck
  case. Another game gets a number only with a source that holds for every set.
- `/games/gundam-card-game` has a block of cases, newest set first (`from=game_cases`); buy blocks and a box's page say the price of one box inside the case.
- One guide, `gundam-booster-box-case-prices`: every set's case, per box, against its cheapest single box, from the day's prices. It says so when single
  boxes are cheaper, which today is most sets. Not a template for other games: one guide, for a product people were seen to buy.
- **Fixed for every game:** the buy block preferred a local shop even when TCGplayer was cheaper in the same currency (an Eternal Nexus case read $1,895 with
  TCGplayer at $1,115). It now shows the cheaper one. Other currencies still show the local shop.
- Read on 12 January and after Blazing Fist (29 January 2027): clicks with `from=game_cases` and `set_quickbuy`. `tests/case-boxes.test.ts`.

## 2026-12-29: the new-year guide, with blocks that move as you scroll (owner)

Bill asked for new-year guides on every site, "really cool, dynamic, like have some scroll animations on the actual blog posts". Ours is
`/blog/new-trading-card-games-2027`: which games start in 2027, and what the first booster box of eight recent games costs today against each
game's newest box (our own daily record). It names its sources and makes no forecast. It does not repeat the price report's tables.

- **`lib/story.ts` + `styles/story.css`**: a photo shelf, figures, a timeline and bars, as plain HTML with CSS scroll timelines. No script. Every
  word and number is in the page and readable with motion off; only transform and (on a computer) blur move, and reduced motion turns it off.
- The stylesheet is imported by `blog/[slug]/layout.tsx`, because the tests render the page itself. A post with story blocks clips sideways overflow
  instead of scrolling it: a scroll box would hold the animations still.

## 2026-12-29: Telling search engines and assistants about the Japanese, Korean and Chinese pages

`/sitemap-asia.xml` is named in robots.txt, never in `/sitemap.xml` (Google's short list). IndexNow, which Bing, Naver and Yandex read, gets the
same pages (`asiaPages`) in the daily send, which waits until the release is live: lists once a day, a box when a local shop's price or stock
moves. llms.txt lists a language only while it has a box in stock. Nothing is asked of Google before 24 January.

## 2026-12-29: "See what's moving" changes calmly, in place (owner)

"the scoll animation that swaps the tabs from deals to movers etc is way too crazy and shifts way too fast and doesnt look modern." The boards
slid sideways, tilted and blurred, one every 480 ms, and a fast scroll played every one of them.

- The boards now lie on one stage that stands still while the page scrolls a stretch below it (38% of a screen a board). One fades into the
  next where it is, over about a second, with a short upward drift; the pictures follow a beat apart. Only opacity and transform move.
- `components/home/use-moving-stage.ts` (the same file on every site that has the section) decides: at least 0.9 s between two changes, none
  while the page is only passing through, straight to the board the scroll rests on. The line under the chosen tab fills with the scroll.
- A tap, an arrow key or a sideways swipe goes straight to a board. Nothing is pinned under reduced motion or where the stage does not fit the
  window (short phones): plain tabs then. Without scripts every board shows. All rows stay real links in the server's HTML.
- On a phone the four products are a list, so a whole board is in sight at once. `tests/home-moving.test.ts`.

## 2026-12-29 · The home page shows what the site does while you scroll, and the search box can be tried with a tap (owner)

"when you scroll down, it visually like shows you like what our website does ... like the price rows and everything in a very, very like very cool
dynamic visual way", and "some suggestions in the search bar for people to click on ... it kind of auto fills it".

- `components/home/PriceStory.tsx`, right after the ads under the hero: one still stage, four steps set by the scroll (`use-moving-stage.ts`). A
  search is typed, the shops' prices arrive, they fall into order with the cheapest on top, then the price line draws. It answers "is this a shop?"
  by showing: you buy from the store, never from us.
- Every figure is real and in the shop's own currency: a product four or more independent shops have in stock today, five of them spread from the
  cheapest up (none over 1.6 times it, so the gap is not flattering), and its recorded daily prices. No eBay, TCGplayer or Amazon price is in it. No
  such product in a market: no section.
- Only opacity and transform move (the line is revealed by a clip). Nothing is pinned under reduced motion or in a window it does not fit: the steps
  are buttons then. The scene is hidden from screen readers; the four steps and the link to all the prices are words in the HTML.
- `components/home/SearchTries.tsx`: up to four searches under the hero's box. A tap types one letter by letter, as keys would, so the box's own list
  opens. It never sends the search. On a phone the box is not focused, because the keyboard would cover the list.
- Counted as `home_moving` `story:step:N`, `story:open` and `story:try:N`. The shared files are the same on every site; `story-site.tsx` and
  `HomeStory.tsx` are each site's own. `tests/price-story.test.ts`.

## 2026-12-29 · The scroll story sits after the ads and the products (owner)

"the scroll through demo should come after and all the ads and everything should still be the main focus on the homepage"

- `HomeStory` moves from right under the hero to below the ads, the moving prices, the product rows and the guides, just above the page's closing
  text and questions. This replaces the place given in the entry above. The story itself and the searches under the search box are unchanged.
- Never put it above an ad, a price row or a product row again. `tests/home-story-place.test.ts`.

## 2026-12-29: Japanese pages: eBay and TCGplayer under every box (owner: "skip [Amazon Japan] for now and focus on ebay and tcgplayer for japan")

- `/ja` home, game and product pages draw an eBay and a TCGplayer link, labelled 広告, under every box tile, beside the shops' yen price. A table of the six
  newest English Pokémon boxes (`englishBoxes`) follows the Pokémon boxes. Korean and Chinese pages are unchanged.
- The two always speak of the same printed language: Japanese for Pokémon Japan, English for One Piece, Fusion World and Gundam (TCGplayer sells the English box).
- `ebayBoxSearchUrl`: eBay's sealed box category, new, Buy It Now, cheapest first from 60% of TCGplayer's price. Checked by eye on eBay: the old cheapest-first
  search opened on single packs. eBay sets "Shipping to" from the visitor's place, so no country is named.
- No eBay price is shown: ours come from US sellers who post inside the US (lib/price-rows.ts). TCGplayer ships to Japan per its help pages, seller by seller; the page says so.

## 2026-12-29 · The leaderboard ad, tested against none (lb1, owner)

"Let's have a leaderboard ad to either eBay or TCGPlayer that's nicely designed and do some testing to see if it actually earns money on
tcgprices and dexcompare"

- One wide bar under the header, above the title of the shopping pages (`lib/leaderboard.ts` holds the list). Not on the home page, which has its
  own ads, nor on a guide, a tool, Premium or an account page. A computer shows three products and a button; a phone shows one, and the whole
  bar is its link.
- Test `lb1`, 31 Dec 2026 to 13 Jan 2027: a third of visitors see none, a third eBay's, a third TCGplayer's. What decides is the paid clicks and
  estimated earnings of the WHOLE visit, not the bar's own clicks, because an ad can take a click the price table would have had. A bar that does
  not raise the visit's earnings is removed.
- The bar's height is held before the first paint, only for visitors who get one, so nothing moves. It scrolls away with the page: not sticky, no
  timer, nothing to close.
- Products come from the page's own set, then its own game, then the most popular; never the product the page is about. TCGplayer's prices stay in
  US$. An eBay price is shown only from a listing read in the last 26 hours on the visitor's own eBay, else the link is a search with no price.
- The test kit now draws among three arms as well as two (`lib/xp.ts`), as DexCompare's does.
- This replaces "no ad above the content" (2026-12-21) for this test only: on 28 December the owner asked for ads "at the very, very top".
- `tests/leaderboard.test.ts`.

## 2026-12-30 · Price charts: 1 and 7 days free, the full history is Premium (owner)

Bill: "for non-premium accounts, they can only see like a 1-day change and a 7-day change. Whereas for premium users, they get the full
price history data. So the site should default to a 7-day change", and a press on 30 days, 3 months or All should "show like, get premium now".

- Every chart opens on 7 days, for members too. 30D, 3M and All are shown with a small padlock; a press opens one quiet line in place with a
  link to `/premium?from=price_history`. It never opens by itself. A range the record cannot fill yet is not offered (3M needs more than 91
  recorded days), and a product with a week or less has nothing locked. Rules: `src/lib/history-access.ts`, `components/premium/HistoryGate.tsx`.
- Pages and the quick view's data are one CDN copy for everyone, so they carry only the last week and the number of recorded days. A member's
  browser asks for the rest from its own CDN-cached route. The lock is on the page, like the Gold tools: the record itself is no secret.
- **The paid ranges draw the shops' own prices only.** TCGplayer's line stays in the free 1 and 7 days: its terms do not let us sell its data.
  A product with no shop price recorded therefore has no locked range.
- Market index charts, a member's own collection chart and guide texts are not changed.

## 2026-12-30 · The item page follows the quick view (owner)

"I want that structure for our item pages as well. Right now we have the best price on the item page. I don't like that ... We don't need to
have that there. Yeah, have the same format, please."

- Left: the photo and the name, TCGplayer's listings, the price alert. Right: eBay's live listings, the price history, then the price rows. A
  block with nothing in it is not drawn. A phone reads one column: product, eBay, TCGplayer, history, alert, rows.
- The best-price box and the jump links are gone. The one-line answer under the name stays (search and AI assistants quote it), with one link
  down to the price rows.
- The listings are the quick view's own blocks and data: no new call to eBay or TCGplayer, never a price row, a rank or "the cheapest".
- Unchanged: addresses, titles, the h1, JSON-LD, the order of the price rows.
- This page keeps its own look (`styles/shop.css` `.pp`), and a phone puts the alert form after the prices: it is tall. The Discord box is last.
- `tests/item-page-order.test.ts`.

## 2026-12-30 · Premium opens at once, a dashboard anyone can see, and a 7-day trial (owner)

"if I hover over it, it should have the drop down, yes, but if I click on it, it should take me to the page"; "Let's give people a 7-day trial ...
we can just say like $0 today"; "a premium dashboard that even non-premium users can see ... a really cool scroll animation"; "it just says my
watches. It doesn't have any details there."

- The header's Premium is a plain link to `/premium` for everyone. A mouse over it still shows the list; a visitor's Silver lines there open that
  feature on the dashboard, which says what it does and how to get it.
- `/premium` opens with the trial button, then every feature with its icon, then the scroll show (`components/plans/PremiumShow.tsx`): one feature
  at a time on a still stage, moved by opacity and transform (soft focus on a computer only), drawn plainly under reduced motion. Its figures are the shops' own prices.
- The trial is 7 days, card required, one per person, on Silver and Gold, given by RiftCompare's shared checkout, which also tells us when an
  account has had it. This replaces "no trials" (11 December).
- Locked controls lead straight to `/premium`. The signed-out alerts page says what alerts do, what is free and both ways in. One line about
  Premium follows a set alert (and the deals list, where there is one). No new pop-up.
- The collection is free, so it is no longer sold as a Premium feature. `tests/premium-open.test.ts`.

## 2026-12-30: Premium in the phone menu opens the page

The live check after the Premium release found that on sites whose phone header has no Premium link, pressing "Premium" in the phone menu
still only opened a list. The owner asked for the page ("if I click on it, it should take me to the page"), so the word is now a link to
`/premium` and only the arrow beside it opens the list (`PremiumMenuList`, `tests/premium-menu-phone.test.ts`).

## 2026-12-30: A free day of Premium for coming back (owner)

Bill: "we need a better loyalty system [...] there should be like a progress bar towards like 1 day of premium, and they can claim it".

- One slim row (`components/plans/DayBar.tsx`) shows the points toward a day of Premium, today's check-in and the claim: on the home page under the
  ads, on the account page and on the Premium pages. 28 points is a day (seven check-ins in a row), one a week at most. The rules live with
  the shared account service (TCGEmpire `lib/loyalty.ts`, DECISIONS.md same date); this site only draws them and keeps no balance.
- `DayBar.tsx` and `day-bar.css` are the same file on every site with accounts; only `day-bar-adapter.ts` differs. Change all of them.
- Nothing opens by itself and nothing is checked in without a press. The page is served with the signed-out row, and every state is as tall.
  The answer is kept in the browser for an hour, so it costs at most one request an hour and only for someone signed in. A dot on the
  account link says today's check-in is waiting.
- Points are never given for pressing an eBay, Amazon or TCGplayer link: Amazon's programme bans it and eBay has not approved it.
- `tests/day-bar.test.ts`.

## 2026-12-30: The card gallery of the next set

The owner asked for galleries of every card shown before the launches from 29 January, for each game and in Google. One page per set, a guide, never a
page per card.

- `gallery: "<slug>"` on a post draws the set's gallery (`lib/launches.ts`, `components/launch-gallery/`, the same files on the sister sites) where its
  html says `<!--launch-gallery-->`. `scripts/launch-cards.ts` reads the cards daily from TCGCSV's copy of TCGplayer's list into `data/launch/`.
- Under six cards with a picture there is no gallery and the post is its list of names, so a page is never an empty promise.
- Pictures are TCGplayer's own, hotlinked. Never another site's scans, a stolen file or invented art.
- TCG Prices is the Yu-Gi-Oh! site Google shows, so Immortal Phoenix's page is here and not on YGO Compare.
- `tests/launch-cards.test.ts`.

## 2026-12-30 · No page spotlights the best price or the store that has it (owner)

"we should not have like an area saying like just specifically spotlighting the best price, like buy from, like cheapest at this site [...] It should be like
a non-biased price row where you have all the price rows, and we still just have eBay and TCG Play at the very top [...] I think it should be like global
standard."

- Gone everywhere: a box, sticky bar, button, tile line, answer sentence, FAQ answer, share text or link picture that names one store as the cheapest.
- In their place: "From $X · N stores" and a link to the price rows. On a phone the bar at the bottom says "See all prices" and goes to the rows.
- Kept: the rows themselves with the small Best price tag, paid rows on top, lists of deals on several products, carts and basket plans, price alerts.
- Expect fewer one-tap clicks to stores from the release date: the short cuts to one store are gone. It is not a fault.
- `tests/no-price-spotlight.test.ts`.

## 2026-12-30 · TCGplayer's listings lead every page: down the sides on computers, under the title elsewhere (owner)

"Why are the TCGPlayer ads listings at the bottom of every page. They should be higher up or on the sides." And: "for pages like the homepage where we
already have the ads we should probably put it on the sides."

- **Why they were at the bottom:** on 21 December the side rails and the top banner went off ("too much of us, repels people"), which left only the block
  under each page's content. This entry reverses the rails half of that day; the banner above the title stays gone, and its code with it.
- **Computers with room beside the page: both side rails** are on again, on every page. They stand still (never follow the scroll). On a home page
  they start under the hero and its two shop ads, which already carry the listings there (`lib/use-rail-top.ts`).
- **Narrower (phones, tablets, small laptops): one compact strip right under the page's title** (`TitleAds.tsx`), and no second block below that page's
  content. A set page's strip leads with the set's own products.
- **Item pages on computers:** a smaller photo, so TCGplayer's own listings under it are in the first screen.
- Watch: people leaving after one page, and TCGplayer clicks per 100 visits, against 21-30 December. Undo: `GUTTER_ADS_ON` and `TITLE_ADS_ON`.
- `tests/phone-tcg-ads.test.ts`.

## 2026-12-30 · The Premium page has one order (owner: "the scroll organisation is messy")

Every feature was told twice before the plans, and the plans started more than six screens down on a computer. The page is now, on every site:

- The offer with the price note; "What Premium does"; the four plans; "Not ready for a plan?" (the ways in without one); "Every feature, by plan" with the
  folded comparison under it; the questions. One heading each, one gap between them.
- The scroll show keeps the list of its features in view and changes only what is inside one still card. One feature leaves before the next arrives, and each
  takes about half a screen of scroll. A screen under 620px high, no scripts or reduced motion: plain cards one under the other.
- `PremiumShow.tsx` and `show.css` are the same files on every site (OP Compare's import differs). `tests/premium-open.test.ts` pins the order.

## 2026-12-30 · eBay's ads get the attention TCGplayer's had (owner)

"Why are we sending triple the buy clicks to TCGPlayer than eBay can we fix that pls - get more eBay ads more attention"

- eBay's row was already first in every price list, and most boxes have an eBay listing, so neither was the cause. What was: TCGplayer's listings came first
  in the home page's ads and the "Suggested for you" panel, and eBay's tiles in the quick view and on product pages had no button.
- Each eBay tile there now shows its name, price and a solid "View on eBay" button (`CardAds.tsx`).
- eBay comes first in the home page's ads and in "Suggested for you" (`mixStores`, the same file on every card site); the two still take turns.
- The tg1 test ended on 30 December, three days early: half of all visitors saw TCGplayer's row lit up in blue, and eBay's never was.
- No row moved, no price changed, no eBay call was added, and nothing names a cheapest shop. TCGplayer keeps every spot it has: the aim is more eBay
  clicks, not fewer TCGplayer ones. Read both together two weeks after release.
- **The new side rails and the strip under the title carry both shops:** eBay on the left with a solid button, TCGplayer on the right; in the strip they take
  turns, eBay first, and each tile names its shop. Each product shows once, at one shop. eBay's price shows only from a listing our import read in the last 26 hours, else the tile is an eBay search
  with no price (`lib/ebay-turn.ts`). No eBay call added, and the strip keeps its height, so nothing moves.
- `tests/ebay-attention.test.ts`.

## 2026-12-30 · Our widgets' credit line is our name, nofollow

Google counts a keyword-rich, followed link handed out inside a widget as link spam, and every snippet we gave away had one ("X price on
TCG Prices"). The line under each widget now names only TCG Prices, with `rel="nofollow"`, and so does the store badge. It still brings readers; it no
longer asks search engines for anything. Links worth having come from pages people quote, not from widgets.

## 2026-12-31 · The ads lead with cases, and with six games instead of one (owner)

"More booster boxes and cases need buy click links pls. We need to advertise those. Cases first as well. Big ticket items. One case purchase can reach out
entire day target ... Also improve tcgprices ads strategy pls with the popular games and Gundam which sold a lot"

- **What was wrong:** the side rails and the strip under the title drew one list for the whole site, and its first 29 tiles were three Pokémon sets, on Gundam,
  One Piece and Magic pages too. The home page's ads held no case at all and no Gundam, while the site's best order was a Gundam case.
- **Site-wide spots** (home ads, rails, strip, leaderboard, "Suggested for you") now take turns between the games in `SITE.adGames`, a case and a box from
  each (`lib/ad-lineup.ts`). Both of the hero's ads are cases, a different one at each shop.
- **A page about one game or one set** (game, type, pre-order, set, singles, guide and product pages) shows that game only: the set's own cases and boxes, then the
  game's. Packs come last.
- **Every game's page has the "booster box cases" block** Gundam's had, with links to buy. The price a box shows only where the count is known.
- A case over US$4,000 waits behind the others. A small "Case" tag sits on the photo where names are cut short.
- `sealed-rank.ts` read "Booster Display Case" (every Magic and Riftbound case) as a storage case; fixed in the same words on every card site.
- No new ad spot, no eBay call, no price rule changed; eBay still goes first. The leaderboard test (lb1) runs on: both its shops got the same change on the same day.
- Read on 14 January: paid clicks per 100 visits, and the share of them on cases (`buy_tier`), against 17-30 December. `tests/ad-lineup.test.ts`.

## 2026-12-31 · A fast scroll speeds the home page's scroll animations up and skips none (owner)

"if I scroll relatively or moderately fast then it skips a lot of the animations which sucks - it should just speed it up but not skip them".
Measured: even a steady 500 pixels a second showed step 1 and then nothing until the scroll rested, because a passing scroll was kept from
changing anything (2026-12-29) and then went straight to the last. That rule is gone.

- `components/home/use-moving-stage.ts` (the same file on every site): the steps follow the scroll one after another, up or down, none left out.
  When the scroll is quicker than they are, every animation on the stage runs quicker (its playback rate, at most 6 times, no step under 240 ms)
  and is back at its calm pace once it has caught up. A tap still goes straight there; reduced motion is unchanged.
- The stage stands still a little longer (56% of a screen for a step of the story, was 42; 44% for a board of moving prices where there is one,
  was 38), so that a quick scroll has room for all of them.
- The story's search results had been there before the search was typed (the CSS variable they wait for was out of their reach). They now arrive as
  it is typed, and the typing is a fifth quicker.
- Checked at 500 to 5,000 pixels a second, with thumb flicks on a slowed phone and with a wheel: every step shows up to about 1,500 a second and
  on repeated flicks. A single sweep of three or more screens a second can carry the stage off the screen before its last step.
  `tests/price-story.test.ts`.

## 2026-12-31 · A push for products of $600 and up (owner)

"we need a big push for big ticket items worth $600+ like cases and try to get the buy_clicks there and users to purchase those items."

- `lib/big-ticket.ts`: big means US$600 or more in the US, the same products in every market. 407 products that day, most of them cases.
- **Home:** "Cases" is a way in under the search box and the first board of "See what's moving", each at the visitor's own market's price (TCGplayer's in US$ where
  no local shop has it).
- **`/sealed/case`** opens with eight popular big cases and their buy buttons, one from each game in turn, above the full list.
- **Set pages** put the set's own case first in the buy block (two at most); the boxes follow.
- **eBay's button** stands on every US$600+ buy row (sub id `<from>_ebay`), beside the other one: before, a case sent people to TCGplayer or to another page of ours.
  The held listing and its price while under 26 hours old, else a tagged search with no price.
- **Ads:** a US$600+ case goes before a cheaper case, and the four tiles a phone shows are three cases and a box. A game with no such case shows a box first.
- Read on 14 January: buy clicks on US$600+ products (`buy_click` product against our prices) and the `big_cases`, `game_cases` and `_ebay` sub ids. `tests/big-ticket.test.ts`.
- On those rows TCGplayer's price and button lead and a cheaper shop in the same currency is named beside it (the 17 December rule for boxes and cases), so one press buys.
- **A wrong number found on the way:** 16 cases ("... Vol.2 - Booster Box Case", "TEKKEN 8 Booster Box Case") said they held 2, 3 or 8 boxes and showed a price a box from
  it. A volume is no longer read as a count (`caseCount`, `sealed-rank.ts`, shared with the other card sites).

## 2026-12-31 · Open virtual packs, with Edit values (owner)

"I want to make a big push towards improving our pack opening simulators ... there should be like a little button where it says like edit values, like where
you can edit like the odds and stuff ... make it feel like a real pack opening experience ... this is for all of our TCG websites."

- A set page gets "Open virtual packs" where somebody has PUBLISHED that set's pull rates (`lib/virtual-pack.ts`: four Riftbound sets, seven Pokémon sets, The Hobbit and Hyperia City). Every other set has no opener: we never make up a rate.
- The rates, whose they are, and the card prices are Rip the Box's (our own site): its static file is read on the server once a day per set (`/api/opener/<set id>`, held
  by the CDN) and checked: rates that don't add up, or a rarity with no cards, and nothing is opened.
- `components/rip/` is ONE kit, the same files on every site with a pack opener (first copy: `compare-empire/ripthebox`; change it there first). Edit values sets the
  visitor's own odds, packs, price and smallest card worth counting, in their browser only; ours stay the defaults, one press away. The wrapper is our own drawing.
- It loads only when it comes near the screen, below every product: no new page, nothing in the sitemap, no single-card page. A pulled card links to TCGplayer, tagged.
- `tests/virtual-pack.test.ts`, `tests/rip-kit.test.ts`.

## 2026-12-31 · The collection opens as a binder (owner)

Bill: "for the collection as well, I kind of want it to like, feel like a binder ... You can kind of like click on a button and it opens it as a
binder and like makes it look nice." `/collection` has an "Open my binder" button: a cover that opens, pages that turn by drag, arrow or key, nine card
pockets or four box pockets a page, set tabs, and a card that comes out of its pocket with its links. The list below is unchanged.

- `components/binder/Binder.tsx`, `binder.css` and `lib/binder.ts` are the same files on all 11 card sites with a collection: change every copy. `binderItem` in `components/vault/VaultView.tsx` hands it the list the page already drew;
  the binder fetches and prices nothing of its own.
- It never opens by itself. Motion is transforms only, no blur or mask (they lag phones), and off for reduced motion. The phone's Back button closes it.
- A sheet's `z-index` is React's: a drag must put its own value back, never "", or a sheet let go half way drops under the pile.
- Event `binder_open` (items). `tests/binder.test.ts`.

## 2027-01-01: v1 finished with no winner; the tile "View deals" button is removed

- **Result (18 to 31 Dec 2026, visitors).** Tile with the button (b): 42 buy clickers of 1,546 exposed, 2.7%. Today's tile (a): 33 of
  1,517, 2.2%. p 0.33 against the 0.04 the test needed. Paid clickers 26 against 23. Nothing to call.
- **Decision.** The programme's rule: no winner, the control stays. The hidden button is out of `TileFace.tsx` and the exposure
  mount is out of the root layout; the `v1` line stays in `lib/xp.ts` as the record. `XpSeenIf` stays in `components/Xp.tsx` for
  the next tile test.
- **Why it did not repeat h1.** On DexCompare and MTG Compare the same button won in three days. Here under 3% of exposed visitors
  click to buy at all, so a tile button has little to move: the gap to close on this site is earlier, at the tile's price and stock.

## 2027-01-01: the side ads are off; the listings lead from under the title (owner)

Owner: "are the ads on the sides doing anything? if not we can get rid of them".
- They were not. From their return on 30 December to 1 January (under two days, over New Year) the side rails took 4 of about 720 computer buy
  clicks on DexCompare, MTG Compare, RiftCompare, OP Compare and TCG Prices together. In two weeks of December they made A$128 on five orders, A$117
  of it one order.
- `GUTTER_ADS_ON` is false on every card site (`components/GutterAds.tsx`). The strip under a page's title (`TitleAds`), eBay and TCGplayer taking
  turns, now shows at every width, where wide windows used to hide it. Home pages keep their hero and browse ads.
- The rail's code stays, unused, so the switch can go back. `tests/phone-tcg-ads.test.ts` pins it off.

## 2027-01-01 · Hellbreak is listed (owner: "All", from the daily ideas)

- `hb`, TCGplayer category 95, our own crawl (no sister site covers it). Its products went up on TCGplayer on 28 December 2026 and Dawn of
  Terror is out on 22 January 2027, so launch searches happen now.
- Its market is not known to pass the US$1M a year rule: the game is not out yet. Look at it in late April 2027, three months after release. If
  few shops hold it and nobody opens its pages, take the line out, with redirects for its pages.
- No logo: it keeps the plain icon. Its menu entry and page appear only once the import has a product for it.

## 2027-01-01: The region row is on the phone home page (owner)

Owner: "On mobile phone we should include the region switcher on the home page to pick a region".

- The home had no region row on a phone. It now has one line under the search: flag and code, every region in view.
- `src/styles/shop.css` `region-strip` is the same block on every site; the header keeps its own region menu. Nothing changes at 640px and up.
  `tests/phone-region-row.test.ts`.

## 2027-01-01: TCG Prices is sealed prices, not booster box prices (owner)

Owner: "Right now, it's only TCG booster box prices. I want it to be TCG sealed prices or sealed products, right? Not just booster boxes ... the homepage should say
that as well. And then our SEO should tailor for like booster packs, booster boxes, booster cases, the whole suite."

- The home page's headline, title, description, questions, first prices (a box, a pack and a case) and ways in name every kind; so do the site's tagline, llms.txt, the
  footer and the link picture (six kinds of product from six games).
- **One page a search.** The home page gives up "TCG booster box prices" to `/sealed/booster-box`, which is now titled that; packs, cases, trainer boxes, bundles and
  decks have theirs the same way. `/sealed` is "Sealed TCG Products & Pre-orders", so it does not compete with the home page. A list of cases that are mostly booster
  box cases says "Booster Case", the words people type.
- **Google's short list goes from 264 to about 300 pages**, measured against the owner's "less is more" of 31 December: each game's own pack and case lists (8 or more
  products, games without a sister site), the Elite Trainer Box and bundle lists, and cases that 3 or more stores have. Single pack pages stay out: they repeat their
  box's page. The lever to go back is `CORE_TYPE_HUBS` in `lib/google-core.ts`.

## 2027-01-01: 20% off the first year of Premium until 10 January (owner)

Owner: "lets give a new year discount for premium".

- 20% off the first 12 months of a new Silver or Gold plan, monthly or yearly, after the free trial. Silver US$4.79 a month or US$39.99 a
  year, Gold US$7.99 or US$63.99, then the normal price. Not Diamond, not passes, not a member's change of plan.
- It ends at midnight US Pacific after 10 January 2027 and switches itself off (`lib/premium-sale.ts`, the same file on every site). Pages
  are stored for hours, so the browser reads the clock (`components/plans/sale.tsx`).
- Why 20%: it brings back last year's yearly price without going under what members who joined before 1 January pay.
- RiftCompare's checkout takes it off for this site, so this must not go live before RiftCompare's. `tests/premium-sale.test.ts`.

## 2027-01-01: Silver's next price rise is 1 March 2027, and product pages say what Premium does (owner)

Owner: "lets get more people to pay for premium. Also the prices should have increased by now. Can we schedule the next price increase for
March 2027 please?" He set the month; the figures and the day are ours, and the 1 January rise (to US$5.99 / 49.99) did happen on time.

- From 1 March 2027, 00:00 Sydney, a NEW Silver member pays US$6.99 a month or US$59.99 a year, and a Month Pass is US$7.99 (it must cost more
  than a month of the plan). Gold, Diamond and the other passes stay. Nobody already paying is re-priced.
- It happens by the clock, with no release that day: `lib/plans.ts` (the same file on every site). RiftCompare's checkout charges for this site by the same clock.
- The note about it shows from 1 to 28 February only. Two months of "going up soon" is noise, and January already has the New Year offer.
- Why so few paid: the plan page sells, but hardly anyone saw it (RiftCompare 42, MTG Compare 33, DexCompare 28 visitors in two weeks). Most
  visitors only see a product page, so one quiet line sits under its price rows (`PremiumLine at="item"`). Never above a price, no pop-up, gone
  for a member.
- `premium_press` in Vercel counts a press on any Premium link, with where it was. Google's count misses visitors who refuse its cookies.
- Read two weeks after it goes live: presses, visits to /premium, checkouts. No presses on the line, and it goes. `tests/premium-item-line.test.ts`.

## 2027-01-01: Hidden from Google no longer means hidden from Brave and Claude

Owner, 1 Jan: "we need to capture all of these AEO opportunities". A page held back from Google alone carried
`<meta name="googlebot" content="noindex, follow">`. Brave, one of the indexes Claude answers from, has no sitemap or IndexNow: it meets
pages through its own browser, and that code (`brave/web-discovery-project`) throws away a page when the letters "noindex" stand anywhere
in its `<head>`, without asking which engine they name. Read live the same day: every page outside the 300 shown to Google carries it.
The tag now says `none`, Google's documented short form of `noindex, nofollow`. Google's answer is the same, the page stays out; the only
difference is that it no longer follows that page's links, and the pages we want in Google are linked from the home page and the
sitemap. Not a header (`X-Robots-Tag: googlebot: noindex`): we could not confirm that Bing reads the name in it. Brave still has to meet
each page, so this opens the door and promises nothing. Undo: write `{ index: false, follow: true }` back.

## 2027-01-01: The price tools go in the public MCP registry

`/mcp` has been live since December and waits on review at ChatGPT and Claude, but was not in the open registry other AI apps and
directories copy from. `server.json` describes it and `mcp-registry.yml` publishes it, by hand, with no key (GitHub vouches for the repository).

## 2027-01-01: The March rise is 30%, and it is said now with what waiting costs (owner)

Owner: "we should make this price rise quite significant as well. We should make it like a 30% price rise. ... it's called cost of delay. So people are
more incentivized to pay for something now if there is a cost for the delay", and "maybe we should say like, we'll be increasing the price every 3 months,
every quarter". This replaces the figures and the February start in the entry above.

- From 1 March 2027, 00:00 Sydney, a NEW Silver member pays US$7.79 a month or US$64.99 a year (30% more on both), and a Month Pass is US$8.99 (it must
  cost more than a month of the plan). Gold, Diamond and the other passes stay. Nobody already paying is re-priced.
- The note on the plan page shows from now until that day: today's price, the March price and day, and what waiting costs over a year (US$21.60 on the
  monthly plan). One quiet line, no countdown, no pop-up. Its figures are worked out from the prices (`RISE_HEADLINE`, `RISE_LINE`).
- It says the price for new members goes up every three months. That must stay true: the next rises are due 1 June, 1 September and 1 December 2027, and each
  is set before the one ahead of it happens. If a rise is ever skipped, take the sentence out the same day.

## 2027-01-01: The ads' games follow what people are buying (owner)

Owner: "we should have ads based on demand ... we should be like running ads based on, where, demand is running and people are buying stuff. ... I'll let
you decide this". The ads inside one game already followed clicks, on this site and on every single-game site. The order of the GAMES here did not: it
was a list written by hand, with Riftbound last.

- `lib/ad-games.ts` orders them every day: half a game's share of buy clicks on our single-game sites, half its share here, the last 7 days counted as
  much as an average week of the last 28. `scripts/ad-demand.ts` adds the clicks up from the sites' own committed `demand.json` files.
- The same clicks choose the SET inside a game (`setPop`): on the first day 46 clicks here had Pokémon led by Black Bolt while hundreds a week on DexCompare
  went to 30th Celebration and Delta Reign. A click here counts as five there (`OWN_CLICK`). Ordering only: no price is ever matched this way.
- On the first day: Pokémon, Magic, Gundam, Riftbound, One Piece, Yu-Gi-Oh! (was Pokémon, Gundam, One Piece, Magic, Yu-Gi-Oh!, Riftbound). Pokémon is
  still the most clicked by far; Magic, One Piece and Riftbound are the ones growing.
- One Piece counts half (`AD_PAYS`): its shoppers click a lot but mostly to independent shops, seldom to the eBay and TCGplayer links these ads are. Read
  it again when a month of clicks can be compared, and take it out if that has changed.
- Gundam never falls below third, where it still shows its case: few click it, but it sells by the case (owner, 31 December).
- Still six games in turn, so no game fills the ads. Numbers older than ten days, or under 200 clicks, give the hand-written order back.
- Found on the way: a set page's buy block could fill all six places with cases (30th Celebration has more than six). It now keeps to two cases, as meant.

## 2027-01-02: The free day leads to a plan, and a padlock is one press from the free trial

Bill, 2 Jan 2027: "I like the retention idea ... check in to get like a day of premium. But we also want to try to get more people to pay for
premium because that's our stable source of income ... do everything in our power to, you know, get people to pay for premium."

- **A free day that ends somewhere.** While an earned day or a pass is on, the check-in row names its end and, once today's check-in is done,
  offers "Keep it" with the price after the free days, straight to checkout. When it is over one quiet link stays until the next one opens. The
  member's own Premium page has the same button at its top. Checkout already took these members, with the trial; no page had told them.
- **One press from a padlock.** The offer under a locked chart range starts the free trial itself (`plans/trial-start.tsx`), with "See plans"
  beside it. It used to open /premium, where the same button waited. An account that has had its free days is no longer told "7 days free" there.
- **Nothing more is given away.** The day still takes 28 points, one a week, never for a member on a plan. No pop-up, no email. Presses are
  counted as `nudge:free-day` and `gate:price-history`. `tests/keep-the-day.test.ts`.

## 2027-01-02: TCGplayer first, eBay second, Amazon third (owner)

Owner: "If there was a priority, it would be number 1 TCG Player, number 2 would be eBay, and then number 3 would be Amazon ... make all the
changes you need." This replaces every older "eBay first" and "cheaper of the two on top" rule (27 October, 6 and 17 November, 30 December).

- One order wherever the three sit together: the pinned rows above the shops, the strip under a page's title, the home page's ads, the sealed
  case offer, the "last viewed" bar, the quick view and the item page. The strip and the home ads still take turns; TCGplayer has the first.
- On a phone TCGplayer's listings now come before eBay's in the quick view and on item pages. A computer keeps the two columns (TCGplayer
  left, eBay right).
- The buy button on a list row (set pages and the sealed lists) goes to TCGplayer's own listing when it has the product at a US$ price.
- Unchanged: shop rows stay sorted by price, the Best price tag stays on the real cheapest, paid rows keep their small Ad tag, and no Amazon
  in strips or pop-ups.

## 2027-01-02: Local events for the single-game sites, read from the shops' own tickets

Owner: "we should probably have events on our individual compare websites ... showing like Lorcana events happening like locally within the region".

- This repo knows the shops, so it does the reading once for every site: `events.yml` (daily, 04:35 UTC; Sundays look for new shops and shelves) runs
  `scripts/events.ts` and replaces the data-only `events` branch: one file per game, never on `main`, never deployed. Each site copies its game's file.
- The source is event tickets in a shop's own public catalogue, through `lib/import/polite-http.ts`. Never a publisher's event finder: Riot's and carde.io's
  terms forbid copying, so the sites link to them instead.
- `lib/events/parse.ts` refuses rather than guesses: one game only, a date it can read one way (03/04 in Canada is refused), the weekday must agree, a title
  and its option must not name different days, no online events, no products. Every rule change gets a real title in `tests/events.test.ts`.
- A shop that does not answer keeps its rows three days. A run that finds under 40% of the last one publishes nothing. Ops check "Local events".

## 2027-01-02: The home page says the site's name first

Owner: searching Google for "tcgprices" shows tcgprices.com.au first and not us. What we read that day: our home page IS in Google (last read 29
December, no fault), but it is not in the first four pages for "tcgprices", nor on the first for "tcgprices.app". Until 25 November it stood at 8 to
10 for that search; that day Google dropped the whole site (600 impressions a day to 0-20), and no change of ours matches it.

- The home page's title opens with the name again ("TCG Prices | TCG Sealed Prices: Booster Boxes, Packs & Cases"). "TCG Sealed Prices" and every
  kind of product stay in it and in the headline (owner, 1 January).
- The site data names the other ways people write it: TCGPrices, tcgprices.app (`ALSO_KNOWN_AS`).
- `sameAs` lists only profiles in this site's own name (Trustpilot, the Chrome extension). It had listed @riftcompare and the family's Discord.
- This cannot lift the whole-site drop by itself. That work is the short page list and mentions on other sites. `tests/own-name.test.ts`.
## 2027-01-02: The search box finds sets and card numbers

Owner, on mydextcg.com's search bar: "if you like search a set or a card number, like the search bar should also still work as well."

- This site lists sealed product, so a card's number ("GD01-001", "LOB-EN001", "SOR 012", "12/204 14") found nothing. Now it finds the set the card is from and that
  set's products (`lib/search-sets.ts`). A set's name or code ("OBF", "sv3") puts a link to the set page first.
- It only adds: a number is read only when the words found no product, a code more than three sets share names none of them, and nothing here touches store matching.
- `lib/card-find.ts` (set names, codes, mistyped words) is the same file on DexCompare, MTG Compare and the sealed card sites; change all of them. `search-sets.ts` is the same on
  the sealed ones. The ideas are common to every card search; the words and the code are ours.
- `tests/card-find.test.ts`, `tests/search-sets.test.ts`.
- Here the box also offers up to three single cards from our own `/singles` search: after the products the words found, first when a card is all they found. For a number read as one
  set's, only that set's cards, since another game can carry the same number.

## 2027-01-02: A release timeline and a market page

Owner, on cardwatch.net, mydextcg.com, tcgcompare.com and pokeprice.gg: "I want you to implement all of these features in one pass and deploy it in one go."

- **Release calendar as a timeline:** what is coming, month by month, soonest first, with a countdown to the next date and links that jump to a month.
- **`/market`:** the week in one page, counted from our own history: how many products are in stock, how many cost less or more than seven days ago, the sets and the biggest
  moves. A week's change needs two shops on both days; a move over 40% is left out as a listing mistake. It counts and dates, and never says where a price will go. Seven days
  only, because longer history is a member feature. No shop is named as the cheapest.
- `lib/release-timeline.ts`, `lib/market-board.ts`, `lib/market-data.ts` and both pages are the same files on the seven sealed card sites. `tests/market-timeline.test.ts`.

## 2027-01-02: TCGplayer, eBay and Amazon always lead, one "View deal" button

Owner: "even if there isnt any ebay price there should be a link - check on ebay"; "THE TOP THREE ROWS SHOULD BE 1. TCGPLAYER, 2. EBAY, 3. AMAZON - AND IF THERE IS NO
PRICE JUST MAKE THE BUTTON SAY "CHECK ON XXX""; "WE SHOULD STILL HAVE SOME EBAY ADS AND THE EBAY PRICE ROW - JUST NOT USING THE API".

- **Every price table and quick view** opens with the three rows, also with no store in stock and on the pre-order lists. Until now Amazon had no row without a live price.
- **One button** (`lib/buy-button.ts`): "View deal" with a price, "Check on ..." without one. Green for the three, grey for every other store. `.btn-buy` is that green now; the
  buttons that buy nothing use `.btn-primary`.
- **A TCGplayer row with only its last known price** is the first row too, still marked with its date, and its button says "Check on TCGplayer".
- **The eBay block is never empty:** with no listing of ours it shows this product and others of its set as tagged searches, with no price and no eBay call.
- **Singapore has no Amazon row:** we have no Amazon programme there. `tests/three-rows.test.ts`.

## 2027-01-02: My collection works like RiftCompare's, and is one tap away (owner)

"WE NEED TO IMPROVE THE COLLECTION TO BE SIMILAR TO HOW RIFTCOMPARE DOES IT ... WE NEED TO BE ABLE TO QUICKLY NAVIGATE TO IT AS WELL".

- The page: value today with this week's change, "Since you bought" (an item's paid price can be typed in), "What moved this week", a search that
  adds without leaving the page, then a picture of everything owned, dearest first.
- The way in: a Collection link in the header (icon from 768px, the word from 1440px, where the row has room), the phone's bottom bar, the menu.
- `w` in `/collection-prices.json` is the price a week ago on the SAME basis as today's, or absent. A price with no such record (often
  TCGplayer's own low) says nothing rather than comparing two different kinds of price; a change over 3x is a wrong listing and is left out. The
  week's total is said only when the items it covers are at least half of the value.
- `lib/vault-board.ts`, `components/vault/VaultBoard.tsx`, `board.css` and `CollectionHeaderLink.tsx` are the same files on nine card sites
  (Dex, MTG, TCG Prices, Gundam, Lorcana, YGO, Cyberpunk, Fab, SWU): change all nine. `tests/vault-board.test.ts`.

## 2027-01-02: The home page shows the rest of the site in moving tiles

Owner: "can we also copy some of the homepage animations that https://dextcg.com/#features and put it on our card engine for all our tcg websites?"
Only the idea is taken (feature tiles whose pictures move as you scroll): no code, picture or wording of theirs.

- `components/home/MovingTiles.tsx` (the same file on the eleven card sites) sits under the price story, low on the page: two drifting rows of real products, an
  alert on a real box, a collection filling up, the same box in each country at its own price, and a card under the scanner. Every picture and price is today's data.
- The pictures follow the scroll (CSS view timelines, transform and opacity only), so a fast scroll plays them faster and skips none. Without support for that, or
  under reduced motion, every tile simply stands finished. No words are ever hidden. `tests/moving-tiles.test.ts`.
- The scanner tile opens `/singles/scan` and names Yu-Gi-Oh! and One Piece: the only two games that scanner reads.

## 2027-01-02: small region switches where prices are read

Bill: "there should be some more small areas that helps the users switch regions in our websites". The header and the home page had the switch; someone who
landed on a list, an item or a quick view had to scroll back up for it. `src/components/RegionLine.tsx` is one line, a flag and the region's name with the browser's own
menu behind it, and it now stands on lists, by the price rows, in the quick view and in the footer wherever one was missing. It is 24 files here.

- The choices are the site's own `MARKETS`: a region added or closed changes every switch with no edit.
- It uses the header's own way of switching, so the pick is remembered and the page reprices or moves to the same page in that region.
- Never a pop-up, a banner or a heading, and no price is converted. 32px to the eye, 44px to a finger.

## 2027-01-02: Visitor counting starts when a person does something

Bill: "whats going on today? This is a huge issue can we fix please? I cant sustain this amount of cost" and "we also need to avoid whats happening to tcgprice in
the future". On 1 January Vercel billed US$25 for this site alone, all but a few dollars of it Web Analytics events (about US$30 a million).

- Cause: from 15:00 UTC on 1 January to 02:00 UTC on 2 January a fleet running real desktop Chrome, from dozens of countries, with no referrer, no bot name and no
  webdriver flag, opened some 200,000 `/singles/...` card pages. Each fired a page view and several custom events: 840,000 in all. It carried on at 1,000 to 3,500
  pages an hour afterwards. Of its sampled visits 73,000 loaded a page and 177 ever moved a mouse, scrolled, tapped or typed.
- `components/HumanAnalytics.tsx` and `lib/human-visit.ts` (the same files on every site) load Vercel's script only at the first real tap, key, scroll or mouse
  move. What came before (the page view, its source, test exposures) is held and sent then. A tab sends at most 300 events. The Japanese, Korean and Chinese pages do the same inline.
- Nobody is blocked and no link, tag, price or page waits for it. A person who opens a page and leaves without touching anything is no longer counted, so visitor
  numbers step down on 2 January 2027; buy clicks do not. Compare rates across that day with care.
- `tests/human-analytics.test.ts` fails a bare `<Analytics>`.

## 2027-01-02: Vercel counts buy clicks only

Owner: "I only care about the buy-click events really. So can we remove all of the useless analytics across all of our websites so that it's only the
buy-click events that are showing through Versal analytics?" Vercel bills every page view and event, and buy clicks were under 2% of them.

- `lib/human-visit.ts` `KEEP_EVENTS` (`buy_click`, and `buy_product`, the same click with its product named) is the whole list. `guardCalls` stands in front
  of Vercel's `window.va`, so every other `track()` call is dropped in the browser and costs nothing; the calls themselves were left in the code.
  `COUNT_PAGE_VIEWS` is false: page views and visitors are no longer counted. Turning it on counts people who did something again.
- A server-side `track()` would skip that gate, so there is none (`tests/human-analytics.test.ts`).
- What stops: visitor and page view numbers, A/B test results (they need the "seen" event), visit steps, page speed, AI referrals, search words, ad views.

## 2027-01-02: Premium leads with the price lock

Owner: "Please make it clear that the prices are locked in for premium and it wont go up if you pay today when the prices go up"; "this is a big
selling point". The promise was the last clause of a small grey note.

- Under the plan page's main button there is now one plain box (`components/plans/PriceLock.tsx`): the lock first, then the March rise and what
  waiting costs. Each paid plan says its own price is locked in, and so do the padlock offers.
- It always names the normal price, never the New Year one: that 20% lasts a year, then the joined-at price applies.
- What is true in the billing: a running plan stays on the price it was bought at, monthly or yearly. Changing plan or billing, or cancelling and
  joining again, takes that day's price, and a pass is paid once and locks nothing. The page says so under "Will my price go up?".
- So never move a member's running plan to a dearer price: the page promises it. The dated box goes by the clock on 1 March 2027; the lock stays.
- `tests/price-lock.test.ts`.
