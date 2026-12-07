import type { Post } from "./types";

// Trend guide batch, 7 Dec 2026: the Homeworlds booster display is tied for second most-clicked product this week
// (data/demand.json) and /games/star-wars-unlimited is the most-viewed game hub. One set's prices and the standard-or-Carbonite
// choice, from the day's data. Prices are tokens; the only fixed fact is TCGplayer's listed release date.
export const swuHomeworldsPrices: Post = {
  slug: "star-wars-unlimited-homeworlds-prices",
  title: "Star Wars Unlimited Homeworlds: Booster Box Price and What to Buy",
  description: "What Star Wars Unlimited Homeworlds costs today: booster display, Carbonite Edition, Spotlight decks and prerelease kit, with the cheapest store.",
  date: "2026-12-07",
  keywords: ["star wars unlimited homeworlds booster box", "homeworlds booster display price", "swu homeworlds price", "homeworlds carbonite edition price", "homeworlds spotlight deck", "where to buy star wars unlimited homeworlds"],
  html: `
<p>Star Wars: Unlimited Homeworlds came out on 9 October 2026, by TCGplayer's listed date. Today the standard booster display is <strong>{{price:710961}}</strong> on TCGplayer's market price and the Carbonite Edition display is <strong>{{price:710968}}</strong>. Which one to buy depends on whether you want packs to open and play with, or the premium versions of the cards; this guide prices every Homeworlds product and walks through that choice.</p>

{{figure:710961}}

<h2>Every Homeworlds product, priced today</h2>
<p>TCGplayer's market price (the average of recent completed sales, in US dollars) beside the cheapest in-stock store listing we can match to that exact product, refreshed with every daily import.</p>
{{sealed:24812}}

<h2>Standard display or Carbonite Edition?</h2>
<ul>
<li><strong>To play or draft:</strong> the standard display ({{price:710961}}). It is the cheapest way to buy many Homeworlds packs; a single pack is {{price:710963}}.</li>
<li><strong>To collect the premium cards:</strong> the Carbonite Edition display ({{price:710968}}), or a single Carbonite pack at {{price:710969}} if you only want a taste. You pay several times the standard price for the treatment, not for more cards to play with.</li>
<li><strong>How big is the premium usually?</strong> Our <a href="/blog/star-wars-unlimited-carbonite-edition-price">Carbonite Edition price study</a> sets the two boxes side by side for every set, so you can see whether Homeworlds' gap is wide or narrow next to earlier sets.</li>
</ul>

<h2>Starting out: the Spotlight decks</h2>
<p>Homeworlds has two Spotlight decks: {{card:721888}} at {{price:721888}} and {{card:722196}} at {{price:722196}}. The pair sold together is {{price:722768}}; compare that with the two single prices added up before you buy the pair. The prerelease kit is {{price:710971}}.</p>

<h2>Before you buy</h2>
<ul>
<li>Check the listing says display (a full box), not a single pack or a case.</li>
<li>Compare stores, not only the market price: open {{card:710961}} for every store, cheapest first, in your own currency.</li>
<li>Every price here is the item price before shipping.</li>
<li>Waiting for a lower price? Set a <a href="/tools/deal-finder">Deal Finder</a> check on the display.</li>
</ul>
<p>All <a href="/games/star-wars-unlimited">Star Wars: Unlimited sealed products</a> are on the game's page.</p>
`,
  faq: [
    { q: "How much is a Star Wars Unlimited Homeworlds booster box?", a: "The standard booster display is {{price:710961}} on TCGplayer's market price today. The table above shows the cheapest store with it in stock." },
    { q: "How much is the Homeworlds Carbonite Edition?", a: "The Carbonite Edition booster display is {{price:710968}} on TCGplayer's market price today, and a single Carbonite pack is {{price:710969}}." },
    { q: "When did Homeworlds release?", a: "9 October 2026, by TCGplayer's listed date." },
  ],
};
