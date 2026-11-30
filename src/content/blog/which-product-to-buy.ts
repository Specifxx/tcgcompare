import type { Post } from "./types";

// "Which <game> product should I buy?" (owner, 2026-11-30: useful guides for SEO; the core update rewards pages that help
// someone decide). One per game no sister site covers, each around {{study:buy:<game>}} (lib/buy-guide.ts): for every kind of
// sealed product, the newest one a US store has in stock today, its cheapest US store price and TCGplayer's market price.
// Every figure is a token, so the page stays true without an edit. No pack count, MSRP or forecast is claimed.

const before = (game: string, hub: string) => `
<h2>Before you pay</h2>
<ul>
<li><strong>Compare stores, not just prices.</strong> Each product page lists every US store with it in stock and says whether today's price is above or below the last 30 days.</li>
<li><strong>Use TCGplayer's market price as the benchmark.</strong> It is the average of recent sales. A store well above it needs a reason, such as stock nobody else has.</li>
<li><strong>Check the case column carefully.</strong> A case is usually several boxes, but a case with one store in stock has no competition on price. Compare its price with that many boxes before buying.</li>
</ul>
<p>Found a price at a store we don't list? Paste its link into <a href="/tools/is-this-a-good-price">Is this a good price?</a> to compare it with every store we read. Every ${game} product we track is on the <a href="/games/${hub}">${game} hub</a>, <a href="/preorders">pre-orders</a> lists what is coming next, and <a href="/blog/how-much-does-a-booster-box-cost">How much does a booster box cost?</a> sets ${game} beside every other game.</p>`;

const faq = (game: string, id: string) => [
  { q: `What is the best ${game} product for a new player?`, a: `A starter or ready-to-play deck: one product, a legal deck, and no guessing. The newest in stock at a US store today is {{fact:buyStarter:${id}}} from {{fact:buyStarterPrice:${id}}}.` },
  { q: `How much is a ${game} booster box?`, a: `The newest ${game} booster box a US store has in stock is {{fact:buyBox:${id}}}, from {{fact:buyBoxPrice:${id}}} at the cheapest US store today, with {{fact:buyBoxStores:${id}}} US stores carrying it.` },
];

export const whichFab: Post = {
  slug: "which-flesh-and-blood-product-to-buy",
  title: "Which Flesh and Blood Product Should You Buy? Decks vs Boxes",
  description: "Armory decks, booster boxes, box sets or cases: what each Flesh and Blood product is for, and the newest one in stock with today's cheapest US store price.",
  date: "2026-11-30",
  keywords: ["which flesh and blood product to buy", "flesh and blood what to buy", "flesh and blood starter deck", "best flesh and blood product for beginners", "flesh and blood booster box or deck"],
  html: `
<p>If you are new to Flesh and Blood, buy a deck. If you already play, the newest booster box, {{fact:buyBox:fab}}, is {{fact:buyBoxPrice:fab}} at the cheapest US store today, and {{fact:buyBoxStores:fab}} US stores have it. The table below shows the newest product of every kind that a US store has in stock, so you can pick by what you want to do.</p>

<h2>Every kind of Flesh and Blood product, newest in stock</h2>
<p>For each kind of sealed product: the newest release a US store has in stock today, the cheapest US store price for it, TCGplayer's market price, how many US stores have it, and how many products of that kind are in stock in total. Prices are US dollars and refresh with every daily import.</p>
{{study:buy:fab}}

<h2>Which one fits you</h2>
<ul>
<li><strong>You want to play this week:</strong> a ready-made deck. The newest in stock is {{fact:buyStarter:fab}} from {{fact:buyStarterPrice:fab}}. A deck is the only product where you know exactly what you get.</li>
<li><strong>You play at your local store and want the current set:</strong> a booster box. It is the cheapest sealed way to open a lot of the newest set at once, and the one most stores stock.</li>
<li><strong>You want one or two packs to try a set:</strong> single booster packs. Check how many stores have them, because a pack sold by only a store or two is often priced well above the box's share.</li>
<li><strong>You want a gift:</strong> a box set or collection. It comes in a display box and is easy to wrap, but it costs more for what is inside than a deck or a box.</li>
</ul>
${before("Flesh and Blood", "flesh-and-blood")}
<p>To see how prices for every Flesh and Blood booster box compare by age and stock, read <a href="/blog/flesh-and-blood-booster-box-prices-by-set">Flesh and Blood booster box prices by set</a>.</p>
`,
  faq: faq("Flesh and Blood", "fab"),
};

export const whichSwu: Post = {
  slug: "which-star-wars-unlimited-product-to-buy",
  title: "Which Star Wars Unlimited Product Should You Buy? Decks vs Boxes",
  description: "Decks, booster displays, prerelease kits or a gift box: which Star Wars Unlimited product fits you, with the newest in stock and its cheapest US store price.",
  date: "2026-11-30",
  keywords: ["which star wars unlimited product to buy", "star wars unlimited what to buy", "star wars unlimited starter deck", "star wars unlimited booster display price", "best star wars unlimited product for beginners"],
  html: `
<p>For a first Star Wars Unlimited purchase, buy a deck. To keep up with the newest set, the booster display, {{fact:buyBox:swu}}, is {{fact:buyBoxPrice:swu}} at the cheapest US store today, and {{fact:buyBoxStores:swu}} US stores have it. The table shows the newest product of every kind in stock, so you can match the product to how you play.</p>

<h2>Every kind of Star Wars Unlimited product, newest in stock</h2>
<p>For each kind: the newest release a US store has in stock, its cheapest US store price, TCGplayer's market price, the number of US stores with it, and how many products of that kind are in stock in all. US dollars, refreshed daily.</p>
{{study:buy:swu}}

<h2>Which one fits you</h2>
<ul>
<li><strong>You want to learn the game:</strong> a starter or spotlight deck. The newest in stock is {{fact:buyStarter:swu}} from {{fact:buyStarterPrice:swu}}, ready to play out of the box.</li>
<li><strong>You are going to a prerelease or want a sealed night at home:</strong> a prerelease kit. It is built for a sealed event, so it is the right product for that and rarely the cheapest way to open packs otherwise.</li>
<li><strong>You build decks from the newest set:</strong> a booster display. Compare it with the pack price: a display is usually the cheaper way to open many packs.</li>
<li><strong>You want a present:</strong> a gift box or collection. Check how many stores have it, because seasonal boxes sell out and their price can jump above TCGplayer's market.</li>
</ul>
${before("Star Wars Unlimited", "star-wars-unlimited")}
<p>For how Carbonite editions are priced against standard boxes, read <a href="/blog/star-wars-unlimited-carbonite-edition-price">Star Wars Unlimited Carbonite price</a>.</p>
`,
  faq: faq("Star Wars Unlimited", "swu"),
};

export const whichWeiss: Post = {
  slug: "which-weiss-schwarz-product-to-buy",
  title: "Which Weiss Schwarz Product Should You Buy? Trial Decks vs Boxes",
  description: "Trial decks, booster boxes, supply sets or cases: what each Weiss Schwarz product is for, with the newest in stock and today's cheapest US store price.",
  date: "2026-11-30",
  keywords: ["which weiss schwarz product to buy", "weiss schwarz trial deck", "weiss schwarz booster box price", "weiss schwarz what to buy", "weiss schwarz for beginners"],
  html: `
<p>Weiss Schwarz sets are built around one series each, so the first choice is the series you want to play. After that, a trial deck gets you started and a booster box builds the deck out. The newest booster box in stock, {{fact:buyBox:ws}}, is {{fact:buyBoxPrice:ws}} at the cheapest US store today, and {{fact:buyBoxStores:ws}} US stores have it.</p>

<h2>Every kind of Weiss Schwarz product, newest in stock</h2>
<p>For each kind: the newest release a US store has in stock, its cheapest US store price, TCGplayer's market price, how many US stores have it, and how many products of that kind are in stock. US dollars, refreshed daily. The newest product is not always your series: open the <a href="/games/weiss-schwarz">Weiss Schwarz hub</a> to find yours.</p>
{{study:buy:ws}}

<h2>Which one fits you</h2>
<ul>
<li><strong>You are starting a series:</strong> its trial deck. The newest in stock is {{fact:buyStarter:ws}} from {{fact:buyStarterPrice:ws}}. It is the cheapest way to try a series before committing to boxes.</li>
<li><strong>You are building a competitive deck for one series:</strong> a booster box of that series. Weiss decks lean on playsets of a series' cards, which a box opens in bulk.</li>
<li><strong>You want the accessories that match:</strong> a supply set, where one is listed for your series.</li>
<li><strong>You buy every box of a series:</strong> a case. Check the store count first: a case one store carries has no price competition.</li>
</ul>
${before("Weiss Schwarz", "weiss-schwarz")}
`,
  faq: faq("Weiss Schwarz", "ws"),
};

export const whichDigimon: Post = {
  slug: "which-digimon-card-game-product-to-buy",
  title: "Which Digimon Card Game Product Should You Buy? Decks vs Boxes",
  description: "Starter decks, booster boxes, packs or cases: what each Digimon Card Game product is for, with the newest in stock and today's cheapest US store price.",
  date: "2026-11-30",
  keywords: ["which digimon card game product to buy", "digimon card game starter deck", "digimon booster box price", "digimon card game what to buy", "digimon tcg for beginners"],
  html: `
<p>Start the Digimon Card Game with a starter deck, then add booster product from the newest set. The newest starter deck in stock, {{fact:buyStarter:dg}}, is {{fact:buyStarterPrice:dg}} at the cheapest US store, and the newest booster box, {{fact:buyBox:dg}}, is {{fact:buyBoxPrice:dg}} with {{fact:buyBoxStores:dg}} US stores carrying it.</p>

<h2>Every kind of Digimon product, newest in stock</h2>
<p>For each kind: the newest release a US store has in stock, its cheapest US store price, TCGplayer's market price, the US stores with it, and how many products of that kind are in stock. US dollars, refreshed daily.</p>
{{study:buy:dg}}

<h2>Which one fits you</h2>
<ul>
<li><strong>You are new:</strong> a starter deck. Each one is a playable deck built around one colour, so pick the one whose Digimon you like.</li>
<li><strong>You want to improve a deck:</strong> a booster box of the set your deck draws from, or single packs if you only want to try a set.</li>
<li><strong>You buy a set every release:</strong> a case, but only where more than one store has it, so you can compare.</li>
</ul>
${before("Digimon", "digimon-card-game")}
`,
  faq: faq("Digimon", "dg"),
};

export const whichUnionArena: Post = {
  slug: "which-union-arena-product-to-buy",
  title: "Which Union Arena Product Should You Buy? Decks vs Boxes",
  description: "Starter decks, booster boxes, packs or cases: what each Union Arena product is for, with the newest in stock and today's cheapest US store price.",
  date: "2026-11-30",
  keywords: ["which union arena product to buy", "union arena starter deck", "union arena booster box price", "union arena what to buy", "union arena for beginners"],
  html: `
<p>Union Arena sells each series on its own, so start with the series you want to play, then its starter deck. The newest starter deck in stock, {{fact:buyStarter:ua}}, is {{fact:buyStarterPrice:ua}} at the cheapest US store, and the newest booster box, {{fact:buyBox:ua}}, is {{fact:buyBoxPrice:ua}} with {{fact:buyBoxStores:ua}} US stores carrying it.</p>

<h2>Every kind of Union Arena product, newest in stock</h2>
<p>For each kind: the newest release a US store has in stock, its cheapest US store price, TCGplayer's market price, the US stores with it, and how many products of that kind are in stock. US dollars, refreshed daily. For your series, open the <a href="/games/union-arena">Union Arena hub</a>.</p>
{{study:buy:ua}}

<h2>Which one fits you</h2>
<ul>
<li><strong>You are starting a series:</strong> its starter deck, the cheapest complete way in.</li>
<li><strong>You are building around one series:</strong> booster boxes of that series. A box with only one or two stores in stock may be cheaper later, once more stores restock.</li>
<li><strong>You only want to try a set:</strong> single packs. Premium packs carry rarer cards and cost more, so compare against standard packs of the same series.</li>
</ul>
${before("Union Arena", "union-arena")}
<p>For what the star rarities mean, read <a href="/blog/union-arena-star-rarities-explained">Union Arena stars explained</a>.</p>
`,
  faq: faq("Union Arena", "ua"),
};

export const WHICH_PRODUCT_POSTS = [whichFab, whichSwu, whichWeiss, whichDigimon, whichUnionArena];
