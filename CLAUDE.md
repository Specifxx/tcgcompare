# Working in this repo

Read `README.md` first. This is TCG Prices (tcgprices.app): **sealed product only, for every trading card game with a
real market**, on one site (`SITE.lines`, 31 games). It began on 2026-11-14 as a copy of YGO Compare's engine with
BandaiCompare's multi-game parts. It is a copy, not a synced sister: change this repo on its own and port fixes by hand.
Game facts live in `src/site.config.ts`; engine code never names a game.

## What gets a page (owner, 2026-11-14)

- Sealed only, and only products with demand today (`lib/import/focus.ts`, `SITE.catalogFocus`): TCGplayer has a
  market price of US$5 or more AND the set is recent (36 months for boxes, cases, trainer boxes, bundles, tins,
  collections and decks; 18 months for packs and the rest), OR one store has it in stock (owner's tap, 2026-11-17: as
  many listings as possible; `minStores` 1; a product with no TCGplayer price and fewer than two offers is noindex and out
  of the sitemap, `cardIndexable`). Inserts and
  accessories never; Search Console demand always. Never widen it to "everything TCGplayer lists": a dead set's packs
  are thin pages.
- A game needs a market of roughly US$1M a year or more (owner). Add one as a line in `SITE.lines` with its TCGplayer
  category id; a game with no product today has no page, menu entry or sitemap URL.
- New games: `new-games.yml` reads TCGplayer's category list weekly and the ops check "New games on TCGplayer" is amber while a
  category we do not list waits (`lib/new-games.ts`). Decide it: a line in `SITE.lines`, or `src/content/new-games-ignored.ts` with why.
- A product the focus drops after it had a page goes to `data/public/culled.json` and must 301 to its set or game
  hub, never 404.

## Sealed prices, not booster box prices (owner, 2027-01-01)

"I want it to be TCG sealed prices or sealed products, right? Not just booster boxes ... SEO should tailor for like booster packs, booster boxes, booster cases,
the whole suite." The home page says "TCG Sealed Prices" and names every kind. One page a search: the home page has "TCG sealed prices", `/sealed/<type>` has its own
kind ("TCG Booster Pack Prices"), `/sealed` is the whole list. Never call the site a booster box site again. `tests/hub-snippet.test.ts`.

## Google sees about 300 pages, everyone else sees them all (2026-12-27)

`lib/google-core.ts` decides which pages Google is asked to look at: booster boxes (8+ stores) and cases (3+) of sets from the last 24
months, the box, pack and case lists (packs and cases with 8+ products), games without a site of their own, upcoming pre-orders, guides and tools. Every other page is `not-google`
(`lib/robots-meta.ts`), never `nobody`: Bing, ChatGPT and the rest keep it. `/sitemap.xml` is that short list; IndexNow sends the full
one. Never add a page type to the sitemap without a line there. Off switch: `GOOGLE_CORE_ONLY`. `tests/google-core.test.ts`.

## Store prices come from the sister sites, by TCGplayer product id only

BandaiCompare is merged here (owner, 2026-11-26; DECISIONS.md): bandaicompare.com 301s every page to its twin here
(`SITE.family.merged`), and its import stays only as the price feed for Union Arena, Fusion World and Digimon. YGO Compare
merged here the same way (owner, 2026-12-09): ygocompare.com 301s to its twins, its import is the Yu-Gi-Oh! feed, and every
group it has in stock is read here whatever its age (`mergedSisterGroups`).


`lib/import/sisters.ts` reads each sister's published data from a sparse checkout (`SISTER_DIR`); no store is visited
for a game a sister covers (our own crawl, below, reads only the games none covers; the one exception is the Sealed
Sniper's single live check of a product before it is posted to Discord, `scripts/sniper.ts`, DECISIONS.md 2026-11-19). OP Compare is read from its
`snapshot` branch (its sealed ids are TCGplayer's), its store list from its `main`. Rift Compare (Riftbound) is read
from `data/public/sealed-listings.json` on its `main`: a group's TCGplayer id is the one in its own TCGplayer row's
url, one id per group and one group per id, or nothing. Never match a sister's offer by title. A sister whose data is
over 72 hours old is skipped and reported in `meta.json`, and so is every store the sister's own import has not read
for 72 hours (its `meta.json` `seen` time). eBay, TCGplayer, Amazon and Cardmarket rows of a sister are left behind, the sister's own eBay listing too
(eBay prices here come only from this site's own pass, below).

A shop on DexCompare's or MTG Compare's `data/public/closed-shops.json` (its own pages say no online orders, or in-store pickup only) is
sold out here for every game (`sellOutClosedShops`, 2026-12-22): never quote one as the cheapest.

## Japanese, Korean and Chinese pages (owner, 2026-12-29; DECISIONS.md)

`/ja`, `/ko`, `/zh` with the English slugs, whole HTML documents from `lib/asia/render.ts` (words in `lib/asia/words.ts`), prices from local shops only
(`scripts/asia-import.ts` -> `data/public/asia.json`). A box shows only by set code or its own local name plus printed language (`lib/asia/match.ts`; rules
may only refuse). Never convert a price or rank across currencies or printed languages; no TCGplayer on `/zh`. No Amazon Japan (owner, 2026-12-29):
`/ja` puts eBay and TCGplayer under every box, both on the same printed language. At most about 50 addresses a language.
Hidden from Google alone until 24 January 2027 (`ASIA_IN_GOOGLE`). `tests/asia-pages.test.ts`.

## Our own crawl (games no sister covers)

For the games no sister prices (the `crawl` words in `site.config.ts`; never a game in a sister's `lines` in
`sisters.ts`, `tests/crawl.test.ts`), this repo reads the stores it already knows itself (owner, 2026-11-14):

- `scripts/crawl-probe.ts` (`crawl-probe.yml`, weekly, its commit never carries a deploy marker) reads robots.txt and
  `/collections.json` (3 pages at most) of each Shopify store in `data/public/stores.json` (platform from the sisters'
  store lists; never a refused or blocked store) and writes `data/crawl/stores.json`: per store and game, at most four
  collections whose handle or title names that game alone, never a singles or accessories collection, and at most
  eight a store in all (so one full read fits the per-store cap). A shop listed in two markets is asked once.
- **Gap games** (`GameLine.gapCrawl`: Union Arena, Fusion World, Digimon; 2026-11-18): BandaiCompare lists few stores, so the
  probe also reads those games' `ownCrawl` words at a directory store BandaiCompare's own list does NOT name, only in the
  slots the uncovered games leave (`capWithGap`), never stealing their collections. A store the sister lists is never read
  for its game, and a sister's row for the same store and product always wins in the import (`addCrawlOffers`).
  Fusion World also sits in a shop's plain "Dragon Ball Super" collection, which DBS Masters' words claim (`GameLine.alsoIn`,
  2026-11-20): a listing there is taken for Fusion World ONLY by its own TCGplayer id with every `pickId` check, and only at a
  store BandaiCompare does not list (`alsoTake` in `scripts/import-all.ts`). Never by title, never another pair without a test.
- `scripts/crawl-uncovered.ts` runs before the import in `refresh-prices.yml` and `trial-import.yml` (never fatal, a
  no-op while the list is empty), reads those collections' `products.json` (4 pages each) and leaves the listings in
  the git-ignored `data/crawl/listings.json`. The import takes a listing ONLY by the TCGplayer id the listing carries
  (`pickId`, `lib/import/crawl.ts`): exactly one catalogue id across its handle, SKUs and photo filenames, of a game it
  was crawled for, no other TCGplayer-shaped id in its handle, SKUs or photos (in the catalogue or not), not foreign,
  unfit (also opened, open box, pre-owned, resealed, empty, a break spot, a repack, missing packs, or a single card's code in the title or handle such as "(ST02-002)", unless TCGplayer's photo proves the id) or another quantity
  ("(6 Boxes)", "Display of 6", "Half"), the title's and a lone variant's product type the same as the id's, and
  `matchSealed` on that game alone agreeing or saying nothing; an id from the handle or a SKU alone (no TCGplayer
  photo of it) also needs the matcher to land on it or the title to name its set. The matcher only refuses; never
  take a crawl listing by its title, EXCEPT an AI placement from the shadow-pass cache (`pickByAi`, owner's yes 2026-11-16,
  light checks and a 40-250% price band; roll back with the repository variable `AI_SHADOW_LIVE=0`) and the shops of `data/crawl/own-stores.json` (owner's yes, 2026-11-15, DECISIONS.md):
  there a listing with no id at all is taken by `pickByTitle`, for EVERY crawled shop since 2026-11-16 (owner: as many
  listings as possible; in stock, one product across the games, its own type, quantity one, price 40-250% of TCGplayer's
  market, never a placeholder price like 99999 or 999900 cents). A listing whose variants are different products is refused whole.
- The offers then go through the same vetting, offer floor and 4x band as a sister's. A store not read this run
  keeps its crawled rows for 72 hours after its last good read (`meta.json` `crawl.seen`), never longer. A collection
  page that fails (5xx, timeout, bad JSON) makes the store not read; a store stopped part way (a failed collection,
  its cap, the budget, the deadline) is `partial`: the collections it read to the end are taken, its other rows
  carried. A 404 or a robots-disallowed path is an honest "nothing here". Stores go least recently tried first
  (`crawl.tried`).
- `lib/import/polite-http.ts` is the only code that visits a store: robots.txt obeyed (RFC 9309 wildcards; missing
  allows, unreadable allows nothing), an honest User-Agent naming tcgprices.app, one request at a time per store a
  second apart (a store is its host: a shop in two markets is one session, its cap counted once for both markets'
  allowance), two stores at a time, 20 s timeouts, a run budget (`CRAWL_BUDGET`, 6,000) and a per-store cap. A
  401/403/429, captcha or challenge page stops that store for the run: never retry it or work around it. The store's
  own currency (`/meta.json`) must be its market's, or the store is skipped.
- `meta.json` `crawl` records each run (stores read and stopped by reason, requests, listings, taken, refused by
  reason); the ops monitor's "Own store crawl" check is red when the list is non-empty and the crawl is stale or read
  no store.

## Local events for the single-game sites (owner, 2027-01-02)

`events.yml` reads event tickets from shops' own catalogues daily (`scripts/events.ts`, `lib/events/parse.ts`) onto the data-only `events` branch; each site copies
its game's file. Rules may only refuse; never copy a publisher's event finder (terms). Real titles in `tests/events.test.ts`.

## Store vetting (owner, 2026-11-14: remove scam and suspicious shops)

`lib/import/vet.ts` judges every store on every import: blocked (`data/store-blocklist.json`, one host per line with
why; a shop on a platform's free address is NOT refused since 2026-11-16, owner: loose vetting), or too cheap to be true (median under 70% of TCGplayer's
market across five or more in-stock products). A single in-stock price under half of market is left out. Rules may
only refuse; never loosen one to keep a store. A refused store is simply absent: never call a named store a scam on a
page. `data/public/store-vetting.json` lists who was refused and why. `tests/vet.test.ts`.

## eBay: our own pass on the second account's keyset (owner, 2026-12-09)

From 2026-11-14 this site had no eBay keyset. On 2026-12-09 the owner gave it FigureCompare's spare calls ("give tcgprices the
spare quota from figurecompare ... make tcgprices hold the account deletion thing"): the second account's keyset ("API4"), shared
ONLY with WargameCompare's weekly Monday run. Never point this site at any other keyset, and never use a sister's eBay listing
(`lib/import/sisters.ts` still leaves them behind).

- The pass is `scripts/import-all.ts` step 3 (`lib/import/ebay.ts` `planSealedCoverage`, the US first), run by `refresh-prices.yml`.
  It is off until the secrets `EBAY_CLIENT_ID` / `EBAY_CLIENT_SECRET` and the variable `TCGPRICES_EBAY_DAILY_CAP` exist (the owner's
  `set-tcgprices-ebay-keys.ps1`). Budget (`lib/import/ebay-budget.ts`, `tests/ebay-budget.test.ts`): a PACIFIC day count in
  `data/state/ebay-usage.json`, at most 4,600; eBay's live remaining never below 300; on a Pacific Monday or Tuesday, until
  WargameCompare's `data/ebay.json` shows a day this week, 2,800 more are left for it; at most 35% of the day per run. Never raise
  the ceiling without the owner. What gets a call first: buy clicks and page views from `data/demand.json` (`lib/import/ebay-demand.ts`).
- A search carries the game's own eBay words (`queryFor`); a listing is kept only by `listingMatches`, new by eBay's own condition (`NOT_NEW`), Buy It Now, a seller in the
  visitor's country with stated postage, within 60-300% of TCGplayer's market, the `ebayTrusted` band and, where five or more shops have it in stock, what they ask
  (`EBAY_BAND`, `lib/import/sanity.ts`); it is shown for 26 hours after the search, then the row falls back to the tagged search with our labelled estimate (`lib/estimate.ts`).
- **An eBay title is read whole (2026-12-23, `lib/import/ebay-title.ts`):** no part, opened, damaged, several or another finish; no other year, volume or series; no other
  product or set of the game named better, read from the catalogue itself. How a game's sellers write is `GameLine.titles` in `site.config.ts`. After changing a rule run
  `npx tsx scripts/ebay-title-audit.ts --pairs` and read what it prints by eye (`tests/ebay-title.test.ts`, `tests/ebay-title-sellers.test.ts`: real titles). Never go back to
  counting words: it let another product through on one row in six and turned right listings away.
- The eBay row is pinned second, under TCGplayer's (owner, 2027-01-02), labelled Ad, campaign 5339155912, customid prefix `tcgprices`. It is never "the cheapest", never a
  store, never in a "Cheapest in" box, an alert, the feed or JSON-LD (`price-rows.ts`, `product-page.ts` `jsonLdOffers`,
  `alert-feed.ts`). The ops check "eBay prices" (`lib/ebay-prices.ts`, `tests/ebay-prices.test.ts`) is red for an eBay row with no
  pass of ours, without postage or past 26 hours, or a pass over its cap.
- eBay's Marketplace Account Deletion endpoint for this keyset is this site's `/api/ebay/account-deletion` (moved from
  FigureCompare 2026-12-09): it must stay deployed while the keyset exists. Never change its path or host or remove
  `EBAY_VERIFICATION_TOKEN` from Vercel Production: eBay disables a keyset whose endpoint stops answering (WargameCompare's
  import too). Ops check "eBay account-deletion endpoint" is red when it does.

## Amazon's price on the Amazon row (not live yet: no credentials)

`scripts/amazon-asins.ts` (in `refresh-prices.yml`, after the import) finds each sealed product's ASIN on each market's own
Amazon with the Creators API's searchItems and keeps it only when `lib/import/amazon-match.ts` reads the title as THAT
product: the title names the product's own game (`amazon` words per line in `site.config.ts`) and no other, it is read
against that game's products only, set names lose their "ME06: " code, other kinds of pack (Double Pack Set, release
event, empty box) are refused, then `matchSealed` decides. Pokémon Japan and foreign-named products are never searched
(every Japanese title is refused). ASINs and misses are committed in `data/amazon/` (prices never);
`scripts/fetch-amazon-prices.ts` runs first in every build into the git-ignored `data/amazon-live/`, and the product page
always shows the row, its number only with a live price under 24 hours old (`lib/amazon-live.ts`). Never a sort, cheapest, deal, feed or
quick-view price. Credentials `AMAZON_CREATORS_AU_*` (and optionally `_US_*`) are **not set yet** in this repo's GitHub
secrets or Vercel: until the owner adds them every run writes `{"state":"off"}` and no row shows.
`tests/amazon-api.test.ts`, `tests/amazon-match.test.ts`.

## Deploys are gated: never add `[deploy]` to a commit subject

One production build per 12 hours, production only (owner, 2026-11-02: Vercel spend capped at $5 to $6 a day).
Production builds only a commit whose SUBJECT carries `[deploy]` (`scripts/vercel-ignore-build.sh`); `[urgent]`
overrides the 12-hour gap only when the owner says so. `refresh-prices.yml` runs twice a day, 12 h 10 min apart, and
its data commit carries the marker: that is the most the cap allows, never schedule a third. "Push to prod" means land
on `main` and ride the next import. Previews are off.

## Cost rules

1. Public data stays in committed files under `data/`; no database, no accounts, no mail key.
2. No `generateStaticParams` that prerenders data-heavy pages. No page or route revalidates under 21600 seconds.
3. Never write anything private to `data/`.
4. Measure `data/` before adding a game with a large catalogue: every server function bundles it.

## Design

**This site has its own page engine (owner, 2026-12-28: "I want tcgprices app to be its own flagship with its own engine";
DECISIONS.md).** Its look and layouts are `src/styles/shop.css` and the components of this repo. Never paste in a page, a component's
look or a stylesheet block from Dex, MTG or Rift; data rules and fixes still port by hand.

- One of each: page title `.page-h1`, section title `.sec-h2`, buy buttons `.btn-buy` (green) and `.btn-store` (grey), other buttons `.btn-primary`, product tile (`ProductTile.tsx`),
  price table (`.pt*`), tabs `.type-tabs`, sideways strip on phones (`TileGrid strip`), page width 1320px. Use them before adding one.
- Home, in order (owner, 2026-12-28, "the show"; DECISIONS.md): a hero that fills the screen (headline, search, ways in, the most-opened
  products falling from blurred to sharp onto one shelf, `home/ShopShelves.tsx`; a display-case ad each side, `HeroAd`; the giveaway only as
  a small sign, top right), the two shop-front ads (`BrowseAds`), the sister links, "See what's moving before you buy" (`home/HomeMoving.tsx`,
  the ONE section of products and deals; a board needs 3 real rows), games, guides, then the rest. No site rating. Never bring back a
  separate deals row, best-seller row or Premium block. `tests/home-ads.test.ts`, `tests/home-moving.test.ts`.
- Home ads and the "Suggested for you" panel (every visitor but Premium members, TCGplayer and eBay in turn, from the visit's second page, no
  timer): browser only, height reserved, no traffic gate, never Amazon; an eBay price only from a held listing under 26 hours old.
- Product and singles card pages (owner, 2026-12-30: the quick view's order): left photo and name, TCGplayer's listings, the alert, facts; right eBay's
  listings, price history, then the price rows. No best-price box, no jump links; an empty TCGplayer block is not drawn, eBay's always is. `tests/item-page-order.test.ts`.
- **What the ads show (owner, 2026-12-31: "Cases first as well. Big ticket items"; "the popular games and Gundam which sold a lot"):** `lib/ad-lineup.ts`. Site-wide
  spots take turns between six games, three cases to a box; a page about one game or set shows
  that game only (`pageAds`, `PageRailAds`), its cases first; both hero ads are cases; a case over US$4,000 waits. A small "Case" tag sits on the photo. Never one
  game's sets in every ad again. **Which games, in what order, follows buy clicks (owner, 2027-01-01: "running ads based on, where, demand is running and people are
  buying stuff"):** `lib/ad-games.ts` from `data/ad-demand.json` (our single-game sites' clicks, daily) and our own; Gundam never below third; `SITE.adGames` is
  only the fallback. Never write the order by hand again. `tests/ad-lineup.test.ts`.
- **$600 and up (owner, 2026-12-31: "a big push for big ticket items worth $600+ like cases"):** `lib/big-ticket.ts`. Cases are a way in and the first board on the home
  page, `/sealed/case` opens with buy buttons, a set's own case leads its buy block, and every US$600+ buy row has eBay's button. `tests/big-ticket.test.ts`.
- Quick view (owner, 2026-12-28): eBay's live listings top right, TCGplayer's under the photo, then a short price history, then the price rows.
- Long lists of sets show 12 with a finder and "Show all"; every link stays in the HTML.
- Light by default, both themes measured (`tests/contrast.test.ts`). The logo is the hand of cards (`public/icon.svg`). Type is Archivo, no
  Geist. No gradient words, solid red blocks, layout shift, content hidden until you scroll or second header row on a phone. Motion is
  transforms and blur only and off for reduced motion. No row is marked or coloured as the cheapest beyond the Best price tag. One prompt per visit.
  Check every change at 390 and 1440px. `tests/minimal-look.test.ts` pins this.

## Guide and blog thumbnails: a real product photo, always (owner, 2026-12-18)

"Make sure all the guides we output have an image thumbnail of an actual product or card or item ... a requirement for any guide
or blog we write in the future." Every post gets one to three TCGplayer product ids in `src/content/blog/photos.ts` (boxes, packs,
decks or cards it is about, hotlinked from TCGplayer's CDN, never copied); they are its card thumbnail, its header picture and its
link preview (`blogOgPhoto`). Never a drawn text-only cover, a generic illustration or AI art as a post's picture.
`tests/blog-photos.test.ts` fails a post without one.

## The site watches itself

`ops-monitor.yml` runs every three hours (on since go-live, 2026-11-14). A new scheduled job, external
API or limit gets a check in `scripts/ops-monitor.ts`.

## URL freeze, and no surprise navigation (owner, 2026-11-17; Grok growth report, items 5 and 9)

- **Public URLs are frozen.** No mass path change (renaming a path pattern, moving a folder of pages, a new slug scheme) ships
  without a redirect map that 301s every old URL to its new one, and a test that pins it. An old URL never 404s.
- **Hosts never change.** An agent never flips a site's host or domain. The one change in force is DexCompare's move to
  dexcompare.io (owner); every other host stays as it is.
- **No pop-unders, no `window.open` on load, no cross-host redirects, no interstitials, no ad-network pop scripts.** The only
  automatic navigation is a same-host market choice, and a click never opens anything but what it names.
- **Two sides, one footer link.** The trading-card and wargame sites (tcgprices, Rift, OP, MTG, Dex, Gundam, Lorcana, YGO, Cyberpunk,
  Bandai, Wargame) are one side of the network; Scent, KaeYoung, Motor, Cam, Figure, Sports cards and Compare Empire are the other.
  A site never lists, tiles, searches or links a site on the other side (`sameSide` in `lib/family-network.ts`, the same file in every
  repo). A page carries at most ONE link to another site of ours, in the footer, to `/our-sites` (brand names, one URL each).
  **The one exception (owner, 2026-12-17: "our flagship website should have some really, really strong links to each other"):** the
  flagship card sites (DexCompare, MTG Compare, RiftCompare, OP Compare, TCG Prices) carry ONE thin row of 2-4 sister links under the
  home page's hero (`FlagshipSisters`, `tests/flagship-sisters.test.ts`): home pages only, card side only, `rel="nofollow"` since 2026-12-28 (one site per game in Google),
  event `cross_site_click` {from, to}. Never on product, set, browse or guide pages.
  A contextual link from a guide to another game is allowed when it is natural; a block repeated on every page is not.

## Price history is a Premium feature (owner, 2026-12-30)

Everyone sees 1D and 7D, 7D first; 30D, 3M and All are locked and a press opens a quiet Premium line in place, never by itself
(`lib/history-access.ts`, `components/premium/HistoryGate.tsx`). Never send more than the free week in a page or the quick view's data. A paid
range draws the shops' own prices only, never TCGplayer's, eBay's or Amazon's. `tests/history-access.test.ts`.

## No best-price spotlight (owner, 2026-12-30)

"We should not have like an area ... spotlighting the best price, like buy from, like cheapest at this site ... It should be like a non-biased price row where
you have all the price rows, and we still just have eBay and TCG Play at the very top." No box, sticky bar, button, tile, sentence, title or link picture
names ONE store as the cheapest or the place to buy. Say "From $X · N stores" and link to the rows. Only the rows name stores, with their small tag; a list
of deals on several products may name each row's store. `tests/no-price-spotlight.test.ts`.

## TCGplayer's and eBay's listings lead every page, under its title (owner, 2026-12-30; no side ads since 2027-01-01)

"Why are the TCGPlayer ads listings at the bottom of every page. They should be higher up or on the sides." One strip right UNDER the page's title at every width
(`TitleAds`), never above it, and then no block below the content. A new list or guide page gets `<TitleAds />`. `tests/phone-tcg-ads.test.ts`.
**No side rails (owner, 2027-01-01: "are the ads on the sides doing anything? if not we can get rid of them"):** 4 of ~720 computer buy clicks on five sites.
`GUTTER_ADS_ON` stays false. **TCGplayer first, eBay second, Amazon third (owner, 2027-01-02: "number 1 TCG Player, number 2 would be
eBay, and then number 3 would be Amazon"):** in every strip, ad, pinned row, listing block and buy button. The strip's tiles still take turns, TCGplayer's first. Replaces every older
"eBay first" line. Computer item pages keep their two columns; on a phone TCGplayer's block comes before eBay's. `tests/ebay-attention.test.ts`.

## Three rows first, one button (owner, 2027-01-02)

"CAN WE MAKE THE BUTTON THE SAME - View Deal ... ALL OTHER VIEW DEALS SHOULD BE GREY - BUT THE EBAY AND TCG PLAYER AND AMAZON ONES ARE GREEN"; "EVEN IF THERE ISNT A
PRICE - THE TOP THREE ROWS SHOULD BE 1. TCGPLAYER, 2. EBAY, 3. AMAZON - AND IF THERE IS NO PRICE JUST MAKE THE BUTTON SAY "CHECK ON XXX"". Every price table and quick
view opens with those three rows, always. A price: "View deal". None: a tagged search with "Check on TCGplayer / eBay / Amazon" and no number. Those three buttons are
green, every other store's is grey. With no eBay listing stored, the eBay block shows tagged search tiles (never an API call, never a price). Amazon only ever shows its API's price.
Replaces every older line on button words and colours, "an empty block is not drawn" for eBay, and "no Amazon" in price rows. `tests/three-rows.test.ts`.

## The home page's moving tiles (owner, 2027-01-02)

`components/home/MovingTiles.tsx` (the same file on all eleven card sites: change every one) sits under the price story, never above an ad or a product row. Real products
and today's prices only; motion follows the scroll and no words are hidden. `tests/moving-tiles.test.ts`.

## Visitor counting waits for a person (owner, 2027-01-02)

Vercel bills every page view and event, and a bot flood cost US$25 in a day. `components/HumanAnalytics.tsx` (the same file on every site) sends nothing until the
visitor's first tap, key, scroll or mouse move. Never mount `<Analytics>` itself. `tests/human-analytics.test.ts`.
**Buy clicks only (owner, 2027-01-02: "only the buy-click events"):** `KEEP_EVENTS` in `lib/human-visit.ts` is all Vercel receives, no page views; any other
`track()` is dropped in the browser, and there is no server-side `track()`. Adding one to the list costs money: the owner's call.

## Checks

```
npm run typecheck
npm run lint
npm test
```

Record non-obvious decisions in `DECISIONS.md` (newest at the bottom).
